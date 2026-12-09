#![allow(dead_code)]

use std::cell::RefCell;
use std::collections::BTreeMap;
use std::rc::Rc;

const MAX_STEPS: usize = 50_000;
const MAX_DEPTH: usize = 96;

thread_local! {
    static LAST_OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
}

#[no_mangle]
pub extern "C" fn wasm_version() -> u32 {
    100
}

#[no_mangle]
pub extern "C" fn wasm_alloc(len: usize) -> *mut u8 {
    let mut buf = Vec::<u8>::with_capacity(len.max(1));
    let ptr = buf.as_mut_ptr();
    std::mem::forget(buf);
    ptr
}

#[no_mangle]
pub extern "C" fn wasm_dealloc(ptr: *mut u8, len: usize) {
    if !ptr.is_null() {
        unsafe {
            let _ = Vec::from_raw_parts(ptr, 0, len.max(1));
        }
    }
}

#[no_mangle]
pub extern "C" fn wasm_eval_nix(ptr: *const u8, len: usize) -> u64 {
    let src = if ptr.is_null() || len == 0 {
        ""
    } else {
        let slice = unsafe { std::slice::from_raw_parts(ptr, len) };
        std::str::from_utf8(slice).unwrap_or("")
    };

    let json = evaluate_source_to_json(src);
    let mut bytes = json.into_bytes();

    let packed = LAST_OUTPUT.with(|cell| {
        let mut out = cell.borrow_mut();
        std::mem::swap(&mut *out, &mut bytes);
        let out_ptr = out.as_ptr() as u64;
        let out_len = out.len() as u64;
        (out_ptr << 32) | (out_len & 0xffff_ffff)
    });
    packed
}

// ============================================================================
// Pure-Rust FIPS 180-4 SHA-256 + Nix Base32
// ============================================================================

const SHA256_K: [u32; 64] = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

fn sha256(data: &[u8]) -> [u8; 32] {
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];

    let bit_len = (data.len() as u64) * 8;
    let mut padded = data.to_vec();
    padded.push(0x80);
    while (padded.len() % 64) != 56 {
        padded.push(0);
    }
    padded.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in padded.chunks_exact(64) {
        let mut w = [0u32; 64];
        for (i, word) in w.iter_mut().take(16).enumerate() {
            let b = i * 4;
            *word = u32::from_be_bytes([chunk[b], chunk[b + 1], chunk[b + 2], chunk[b + 3]]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16].wrapping_add(s0).wrapping_add(w[i - 7]).wrapping_add(s1);
        }

        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let temp1 = hh.wrapping_add(s1).wrapping_add(ch).wrapping_add(SHA256_K[i]).wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let temp2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(temp1);
            d = c;
            c = b;
            b = a;
            a = temp1.wrapping_add(temp2);
        }

        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }

    let mut out = [0u8; 32];
    for (i, word) in h.iter().enumerate() {
        out[i * 4..i * 4 + 4].copy_from_slice(&word.to_be_bytes());
    }
    out
}

fn sha256_hex(data: &[u8]) -> String {
    let digest = sha256(data);
    let mut s = String::with_capacity(64);
    for b in digest {
        s.push_str(&format!("{b:02x}"));
    }
    s
}

fn nix_base32_32chars(digest: &[u8; 32]) -> String {
    // Standard Nix store path compressed 20-byte xor-folded hash in nixbase32
    let mut folded = [0u8; 20];
    for (i, b) in digest.iter().enumerate() {
        folded[i % 20] ^= *b;
    }
    const ALPHABET: &[u8] = b"0123456789abcdfghijklmnpqrsvwxyz";
    let mut out = String::with_capacity(32);
    for n in (0..32).rev() {
        let bit_idx = n * 5;
        let byte_idx = bit_idx / 8;
        let rem = bit_idx % 8;
        let lo = folded.get(byte_idx).copied().unwrap_or(0) as u16;
        let hi = folded.get(byte_idx + 1).copied().unwrap_or(0) as u16;
        let idx = (((lo | (hi << 8)) >> rem) & 0x1f) as usize;
        out.push(ALPHABET[idx] as char);
    }
    out
}

// ============================================================================
// Lexer & AST
// ============================================================================

#[derive(Clone, Debug, PartialEq)]
enum Tok {
    Int(i64),
    Float(f64),
    Ident(String),
    Path(String),
    StrStart(bool), // true if ''...''
    StrLit(String),
    InterpOpen,
    StrEnd,
    KwLet,
    KwIn,
    KwRec,
    KwInherit,
    KwIf,
    KwThen,
    KwElse,
    KwWith,
    KwAssert,
    KwOr,
    LParen,
    RParen,
    LBrace,
    RBrace,
    LBracket,
    RBracket,
    Semi,
    Colon,
    Comma,
    Dot,
    At,
    Ellipsis,
    Question,
    Assign,
    Bang,
    Plus,
    Minus,
    Star,
    Slash,
    PlusPlus,
    SlashSlash,
    Arrow,
    Eq,
    Neq,
    Lt,
    Lte,
    Gt,
    Gte,
    And,
    Or,
    Eof,
}

fn is_ident_start(c: char) -> bool {
    c.is_ascii_alphabetic() || c == '_'
}

fn is_ident_cont(c: char) -> bool {
    c.is_ascii_alphanumeric() || c == '_' || c == '\'' || c == '-'
}

fn is_path_char(c: char) -> bool {
    c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-' | '+' | '/')
}

fn tokenize(src: &str) -> Result<Vec<Tok>, String> {
    let bytes = src.as_bytes();
    let n = bytes.len();
    let mut i = 0;
    let mut toks = Vec::new();
    let mut mode_stack: Vec<(bool, usize)> = Vec::new(); // (is_indented, brace_depth)

    while i < n {
        let ch = bytes[i] as char;
        if ch.is_ascii_whitespace() {
            i += 1;
            continue;
        }
        // Line comment
        if ch == '#' {
            while i < n && bytes[i] != b'\n' {
                i += 1;
            }
            continue;
        }
        // Block comment /* ... */
        if ch == '/' && i + 1 < n && bytes[i + 1] == b'*' {
            i += 2;
            let mut closed = false;
            while i + 1 < n {
                if bytes[i] == b'*' && bytes[i + 1] == b'/' {
                    i += 2;
                    closed = true;
                    break;
                }
                i += 1;
            }
            if !closed {
                return Err("syntax error: unterminated block comment '/*'".into());
            }
            continue;
        }

        // Indented multiline string '' ... ''
        if ch == '\'' && i + 1 < n && bytes[i + 1] == b'\'' {
            i += 2;
            toks.push(Tok::StrStart(true));
            lex_string_segment(src, &mut i, true, &mut toks, &mut mode_stack)?;
            continue;
        }

        // Double quoted string "..."
        if ch == '"' {
            i += 1;
            toks.push(Tok::StrStart(false));
            lex_string_segment(src, &mut i, false, &mut toks, &mut mode_stack)?;
            continue;
        }

        // Paths starting with ./ or ../ or ~/ or /seg
        if (ch == '.' && i + 1 < n && bytes[i + 1] == b'/')
            || (ch == '.' && i + 2 < n && bytes[i + 1] == b'.' && bytes[i + 2] == b'/')
            || (ch == '~' && i + 1 < n && bytes[i + 1] == b'/')
            || (ch == '/' && i + 1 < n && (bytes[i + 1] as char) != '/' && (bytes[i + 1] as char) != '*' && is_path_char(bytes[i + 1] as char))
        {
            // Disambiguate `a /b` vs `/b/c`: if `/` starts without leading `.`, require next char not space
            let start = i;
            if ch != '/' || !matches!(toks.last(), Some(Tok::Int(_) | Tok::Float(_) | Tok::Ident(_) | Tok::RParen)) {
                i += 1;
                while i < n && is_path_char(bytes[i] as char) {
                    i += 1;
                }
                toks.push(Tok::Path(src[start..i].to_string()));
                continue;
            }
        }

        // Multi-char operators
        if src[i..].starts_with("...") {
            toks.push(Tok::Ellipsis);
            i += 3;
            continue;
        }
        if src[i..].starts_with("++") {
            toks.push(Tok::PlusPlus);
            i += 2;
            continue;
        }
        if src[i..].starts_with("//") {
            toks.push(Tok::SlashSlash);
            i += 2;
            continue;
        }
        if src[i..].starts_with("->") {
            toks.push(Tok::Arrow);
            i += 2;
            continue;
        }
        if src[i..].starts_with("==") {
            toks.push(Tok::Eq);
            i += 2;
            continue;
        }
        if src[i..].starts_with("!=") {
            toks.push(Tok::Neq);
            i += 2;
            continue;
        }
        if src[i..].starts_with("<=") {
            toks.push(Tok::Lte);
            i += 2;
            continue;
        }
        if src[i..].starts_with(">=") {
            toks.push(Tok::Gte);
            i += 2;
            continue;
        }
        if src[i..].starts_with("&&") {
            toks.push(Tok::And);
            i += 2;
            continue;
        }
        if src[i..].starts_with("||") {
            toks.push(Tok::Or);
            i += 2;
            continue;
        }

        // Single-char tokens
        let single = match ch {
            '(' => Some(Tok::LParen),
            ')' => Some(Tok::RParen),
            '{' => {
                if let Some((_, d)) = mode_stack.last_mut() {
                    *d += 1;
                }
                Some(Tok::LBrace)
            }
            '}' => {
                if let Some((is_ind, d)) = mode_stack.last_mut() {
                    if *d == 0 {
                        let ind = *is_ind;
                        mode_stack.pop();
                        i += 1;
                        toks.push(Tok::StrEnd); // Closes InterpOpen inside string context
                        lex_string_segment(src, &mut i, ind, &mut toks, &mut mode_stack)?;
                        continue;
                    } else {
                        *d -= 1;
                    }
                }
                Some(Tok::RBrace)
            }
            '[' => Some(Tok::LBracket),
            ']' => Some(Tok::RBracket),
            ';' => Some(Tok::Semi),
            ':' => Some(Tok::Colon),
            ',' => Some(Tok::Comma),
            '.' => Some(Tok::Dot),
            '@' => Some(Tok::At),
            '?' => Some(Tok::Question),
            '=' => Some(Tok::Assign),
            '!' => Some(Tok::Bang),
            '+' => Some(Tok::Plus),
            '-' => Some(Tok::Minus),
            '*' => Some(Tok::Star),
            '/' => Some(Tok::Slash),
            '<' => Some(Tok::Lt),
            '>' => Some(Tok::Gt),
            _ => None,
        };
        if let Some(t) = single {
            toks.push(t);
            i += 1;
            continue;
        }

        // Numbers (int or float)
        if ch.is_ascii_digit() {
            let start = i;
            while i < n && (bytes[i] as char).is_ascii_digit() {
                i += 1;
            }
            let mut is_float = false;
            if i < n && bytes[i] == b'.' && i + 1 < n && (bytes[i + 1] as char).is_ascii_digit() {
                is_float = true;
                i += 1;
                while i < n && (bytes[i] as char).is_ascii_digit() {
                    i += 1;
                }
            }
            let raw = &src[start..i];
            if is_float {
                let v = raw.parse::<f64>().map_err(|_| format!("invalid float literal '{raw}'"))?;
                toks.push(Tok::Float(v));
            } else {
                let v = raw.parse::<i64>().map_err(|_| format!("invalid integer literal '{raw}'"))?;
                toks.push(Tok::Int(v));
            }
            continue;
        }

        // Identifiers / keywords (or unquoted Nix URI/path like `nixpkgs/tarball`)
        if is_ident_start(ch) {
            let start = i;
            i += 1;
            while i < n && is_ident_cont(bytes[i] as char) {
                i += 1;
            }
            let word = &src[start..i];
            let kw = match word {
                "let" => Tok::KwLet,
                "in" => Tok::KwIn,
                "rec" => Tok::KwRec,
                "inherit" => Tok::KwInherit,
                "if" => Tok::KwIf,
                "then" => Tok::KwThen,
                "else" => Tok::KwElse,
                "with" => Tok::KwWith,
                "assert" => Tok::KwAssert,
                "or" => Tok::KwOr,
                _ => Tok::Ident(word.to_string()),
            };
            toks.push(kw);
            continue;
        }

        return Err(format!("syntax error: unexpected character '{ch}' at byte {i}"));
    }

    if !mode_stack.is_empty() {
        return Err("syntax error: unterminated string interpolation '${'".into());
    }
    toks.push(Tok::Eof);
    Ok(toks)
}

fn lex_string_segment(
    src: &str,
    i: &mut usize,
    indented: bool,
    toks: &mut Vec<Tok>,
    mode_stack: &mut Vec<(bool, usize)>,
) -> Result<(), String> {
    let bytes = src.as_bytes();
    let n = bytes.len();
    let mut cur = String::new();

    while *i < n {
        if !indented {
            let b = bytes[*i];
            if b == b'"' {
                *i += 1;
                if !cur.is_empty() {
                    toks.push(Tok::StrLit(cur));
                }
                toks.push(Tok::StrEnd);
                return Ok(());
            }
            if b == b'$' && *i + 1 < n && bytes[*i + 1] == b'{' {
                if !cur.is_empty() {
                    toks.push(Tok::StrLit(cur));
                }
                *i += 2;
                toks.push(Tok::InterpOpen);
                mode_stack.push((false, 0));
                return Ok(());
            }
            if b == b'\\' {
                *i += 1;
                if *i >= n {
                    return Err("syntax error: trailing '\\' in string".into());
                }
                let esc = bytes[*i] as char;
                *i += 1;
                cur.push(match esc {
                    'n' => '\n',
                    'r' => '\r',
                    't' => '\t',
                    other => other,
                });
                continue;
            }
            let ch = src[*i..].chars().next().unwrap();
            *i += ch.len_utf8();
            cur.push(ch);
        } else {
            // Indented '' ... '' string
            if bytes[*i] == b'\'' && *i + 1 < n && bytes[*i + 1] == b'\'' {
                if *i + 2 < n && bytes[*i + 2] == b'\'' {
                    cur.push_str("''");
                    *i += 3;
                    continue;
                }
                if *i + 2 < n && bytes[*i + 2] == b'$' {
                    cur.push('$');
                    *i += 3;
                    continue;
                }
                if *i + 2 < n && bytes[*i + 2] == b'\\' {
                    *i += 3;
                    if *i < n {
                        let esc = bytes[*i] as char;
                        *i += 1;
                        cur.push(match esc {
                            'n' => '\n',
                            'r' => '\r',
                            't' => '\t',
                            other => other,
                        });
                    }
                    continue;
                }
                *i += 2;
                if !cur.is_empty() {
                    toks.push(Tok::StrLit(cur));
                }
                toks.push(Tok::StrEnd);
                return Ok(());
            }
            if bytes[*i] == b'$' && *i + 1 < n && bytes[*i + 1] == b'{' {
                if !cur.is_empty() {
                    toks.push(Tok::StrLit(cur));
                }
                *i += 2;
                toks.push(Tok::InterpOpen);
                mode_stack.push((true, 0));
                return Ok(());
            }
            let ch = src[*i..].chars().next().unwrap();
            *i += ch.len_utf8();
            cur.push(ch);
        }
    }

    Err(if indented {
        "syntax error: unterminated indented string \"''\"".into()
    } else {
        "syntax error: unterminated string '\"'".into()
    })
}

// ============================================================================
// AST Nodes & Parser
// ============================================================================

#[derive(Clone, Debug)]
enum StrPart {
    Lit(String),
    Interp(Box<Expr>),
}

#[derive(Clone, Debug)]
enum AttrSeg {
    Static(String),
    Dynamic(Expr),
}

#[derive(Clone, Debug)]
struct FormalArg {
    name: String,
    default: Option<Expr>,
}

#[derive(Clone, Debug)]
enum Pattern {
    Ident(String),
    Formals {
        fields: Vec<FormalArg>,
        ellipsis: bool,
        bind: Option<String>,
    },
}

#[derive(Clone, Debug)]
enum Binding {
    AttrPath(Vec<AttrSeg>, Expr),
    Inherit(Option<Expr>, Vec<String>),
}

#[derive(Clone, Copy, Debug)]
enum BinOp {
    Imply,
    Or,
    And,
    Eq,
    Neq,
    Lt,
    Lte,
    Gt,
    Gte,
    Update,
    Add,
    Sub,
    Concat,
    Mul,
    Div,
}

#[derive(Clone, Debug)]
enum Expr {
    Int(i64),
    Float(f64),
    Var(String),
    Path(String),
    Str { indented: bool, parts: Vec<StrPart> },
    List(Vec<Expr>),
    AttrSet { rec: bool, bindings: Vec<Binding> },
    Let { bindings: Vec<Binding>, body: Box<Expr> },
    With { ns: Box<Expr>, body: Box<Expr> },
    Assert { cond: Box<Expr>, body: Box<Expr> },
    If { cond: Box<Expr>, then_b: Box<Expr>, else_b: Box<Expr> },
    Lambda { pat: Pattern, body: Box<Expr> },
    App(Box<Expr>, Box<Expr>),
    Select { base: Box<Expr>, path: Vec<AttrSeg>, default: Option<Box<Expr>> },
    HasAttr { base: Box<Expr>, path: Vec<AttrSeg> },
    Not(Box<Expr>),
    Neg(Box<Expr>),
    Bin(BinOp, Box<Expr>, Box<Expr>),
}

struct Parser {
    toks: Vec<Tok>,
    pos: usize,
}

impl Parser {
    fn peek(&self) -> &Tok {
        self.toks.get(self.pos).unwrap_or(&Tok::Eof)
    }

    fn peek2(&self) -> &Tok {
        self.toks.get(self.pos + 1).unwrap_or(&Tok::Eof)
    }

    fn next(&mut self) -> Tok {
        let t = self.peek().clone();
        if self.pos < self.toks.len() {
            self.pos += 1;
        }
        t
    }

    fn expect(&mut self, expected: &Tok, msg: &str) -> Result<(), String> {
        if self.peek() == expected {
            self.next();
            Ok(())
        } else {
            Err(format!("syntax error: {msg} (found {:?})", self.peek()))
        }
    }

    fn parse_program(&mut self) -> Result<Expr, String> {
        let e = self.parse_expr()?;
        if *self.peek() != Tok::Eof {
            return Err(format!("syntax error: unexpected trailing token {:?}", self.peek()));
        }
        Ok(e)
    }

    fn is_lambda_start(&self) -> bool {
        match self.peek() {
            Tok::Ident(_) => matches!(self.peek2(), Tok::Colon | Tok::At),
            Tok::LBrace => {
                // Scan forward safely matching braces to see if followed by `:` or `@`
                let mut idx = self.pos;
                let mut depth = 0usize;
                while let Some(t) = self.toks.get(idx) {
                    match t {
                        Tok::LBrace => depth += 1,
                        Tok::RBrace => {
                            if depth == 0 {
                                return false;
                            }
                            depth -= 1;
                            if depth == 0 {
                                return matches!(self.toks.get(idx + 1), Some(Tok::Colon | Tok::At));
                            }
                        }
                        Tok::Eof => return false,
                        _ => {}
                    }
                    idx += 1;
                }
                false
            }
            _ => false,
        }
    }

    fn parse_expr(&mut self) -> Result<Expr, String> {
        if self.is_lambda_start() {
            return self.parse_lambda();
        }
        match self.peek() {
            Tok::KwLet => {
                self.next();
                let bindings = self.parse_bindings(true)?;
                self.expect(&Tok::KwIn, "expected 'in' after let bindings")?;
                let body = self.parse_expr()?;
                Ok(Expr::Let { bindings, body: Box::new(body) })
            }
            Tok::KwWith => {
                self.next();
                let ns = self.parse_expr()?;
                self.expect(&Tok::Semi, "expected ';' after 'with' expression")?;
                let body = self.parse_expr()?;
                Ok(Expr::With { ns: Box::new(ns), body: Box::new(body) })
            }
            Tok::KwAssert => {
                self.next();
                let cond = self.parse_expr()?;
                self.expect(&Tok::Semi, "expected ';' after 'assert' condition")?;
                let body = self.parse_expr()?;
                Ok(Expr::Assert { cond: Box::new(cond), body: Box::new(body) })
            }
            Tok::KwIf => {
                self.next();
                let cond = self.parse_expr()?;
                self.expect(&Tok::KwThen, "expected 'then'")?;
                let then_b = self.parse_expr()?;
                self.expect(&Tok::KwElse, "expected 'else'")?;
                let else_b = self.parse_expr()?;
                Ok(Expr::If { cond: Box::new(cond), then_b: Box::new(then_b), else_b: Box::new(else_b) })
            }
            _ => self.parse_imply(),
        }
    }

    fn parse_lambda(&mut self) -> Result<Expr, String> {
        let pat = match self.peek().clone() {
            Tok::Ident(name) => {
                self.next();
                if *self.peek() == Tok::At {
                    self.next();
                    let (fields, ellipsis) = self.parse_formals()?;
                    Pattern::Formals { fields, ellipsis, bind: Some(name) }
                } else {
                    Pattern::Ident(name)
                }
            }
            Tok::LBrace => {
                let (fields, ellipsis) = self.parse_formals()?;
                let bind = if *self.peek() == Tok::At {
                    self.next();
                    match self.next() {
                        Tok::Ident(n) => Some(n),
                        other => return Err(format!("expected identifier after '@', found {other:?}")),
                    }
                } else {
                    None
                };
                Pattern::Formals { fields, ellipsis, bind }
            }
            other => return Err(format!("unexpected lambda start {other:?}")),
        };
        self.expect(&Tok::Colon, "expected ':' in lambda")?;
        let body = self.parse_expr()?;
        Ok(Expr::Lambda { pat, body: Box::new(body) })
    }

    fn parse_formals(&mut self) -> Result<(Vec<FormalArg>, bool), String> {
        self.expect(&Tok::LBrace, "expected '{'")?;
        let mut fields = Vec::new();
        let mut ellipsis = false;
        while *self.peek() != Tok::RBrace {
            if *self.peek() == Tok::Ellipsis {
                self.next();
                ellipsis = true;
                if *self.peek() == Tok::Comma {
                    self.next();
                }
                break;
            }
            let name = match self.next() {
                Tok::Ident(s) => s,
                other => return Err(format!("expected formal parameter name, found {other:?}")),
            };
            let default = if *self.peek() == Tok::Question {
                self.next();
                Some(self.parse_expr()?)
            } else {
                None
            };
            fields.push(FormalArg { name, default });
            if *self.peek() == Tok::Comma {
                self.next();
            } else {
                break;
            }
        }
        self.expect(&Tok::RBrace, "expected '}'")?;
        Ok((fields, ellipsis))
    }

    fn parse_imply(&mut self) -> Result<Expr, String> {
        let lhs = self.parse_or()?;
        if *self.peek() == Tok::Arrow {
            self.next();
            let rhs = self.parse_imply()?;
            Ok(Expr::Bin(BinOp::Imply, Box::new(lhs), Box::new(rhs)))
        } else {
            Ok(lhs)
        }
    }

    fn parse_or(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_and()?;
        while *self.peek() == Tok::Or {
            self.next();
            let rhs = self.parse_and()?;
            e = Expr::Bin(BinOp::Or, Box::new(e), Box::new(rhs));
        }
        Ok(e)
    }

    fn parse_and(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_eq()?;
        while *self.peek() == Tok::And {
            self.next();
            let rhs = self.parse_eq()?;
            e = Expr::Bin(BinOp::And, Box::new(e), Box::new(rhs));
        }
        Ok(e)
    }

    fn parse_eq(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_cmp()?;
        while matches!(self.peek(), Tok::Eq | Tok::Neq) {
            let op = if *self.peek() == Tok::Eq { BinOp::Eq } else { BinOp::Neq };
            self.next();
            let rhs = self.parse_cmp()?;
            e = Expr::Bin(op, Box::new(e), Box::new(rhs));
        }
        Ok(e)
    }

    fn parse_cmp(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_update()?;
        while matches!(self.peek(), Tok::Lt | Tok::Lte | Tok::Gt | Tok::Gte) {
            let op = match self.next() {
                Tok::Lt => BinOp::Lt,
                Tok::Lte => BinOp::Lte,
                Tok::Gt => BinOp::Gt,
                _ => BinOp::Gte,
            };
            let rhs = self.parse_update()?;
            e = Expr::Bin(op, Box::new(e), Box::new(rhs));
        }
        Ok(e)
    }

    fn parse_update(&mut self) -> Result<Expr, String> {
        let lhs = self.parse_not()?;
        if *self.peek() == Tok::SlashSlash {
            self.next();
            let rhs = self.parse_update()?;
            Ok(Expr::Bin(BinOp::Update, Box::new(lhs), Box::new(rhs)))
        } else {
            Ok(lhs)
        }
    }

    fn parse_not(&mut self) -> Result<Expr, String> {
        if *self.peek() == Tok::Bang {
            self.next();
            Ok(Expr::Not(Box::new(self.parse_not()?)))
        } else {
            self.parse_add()
        }
    }

    fn parse_add(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_mul()?;
        while matches!(self.peek(), Tok::Plus | Tok::Minus | Tok::PlusPlus) {
            let op = match self.next() {
                Tok::Plus => BinOp::Add,
                Tok::Minus => BinOp::Sub,
                _ => BinOp::Concat,
            };
            let rhs = self.parse_mul()?;
            e = Expr::Bin(op, Box::new(e), Box::new(rhs));
        }
        Ok(e)
    }

    fn parse_mul(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_has_attr()?;
        while matches!(self.peek(), Tok::Star | Tok::Slash) {
            let op = if self.next() == Tok::Star { BinOp::Mul } else { BinOp::Div };
            let rhs = self.parse_has_attr()?;
            e = Expr::Bin(op, Box::new(e), Box::new(rhs));
        }
        Ok(e)
    }

    fn parse_has_attr(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_neg()?;
        while *self.peek() == Tok::Question {
            self.next();
            let path = self.parse_attrpath()?;
            e = Expr::HasAttr { base: Box::new(e), path };
        }
        Ok(e)
    }

    fn parse_neg(&mut self) -> Result<Expr, String> {
        if *self.peek() == Tok::Minus {
            self.next();
            Ok(Expr::Neg(Box::new(self.parse_neg()?)))
        } else {
            self.parse_app()
        }
    }

    fn can_start_select(&self) -> bool {
        matches!(
            self.peek(),
            Tok::Int(_)
                | Tok::Float(_)
                | Tok::Ident(_)
                | Tok::Path(_)
                | Tok::StrStart(_)
                | Tok::LParen
                | Tok::LBrace
                | Tok::LBracket
                | Tok::KwRec
        )
    }

    fn parse_app(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_select()?;
        while self.can_start_select() {
            let arg = self.parse_select()?;
            e = Expr::App(Box::new(e), Box::new(arg));
        }
        Ok(e)
    }

    fn parse_select(&mut self) -> Result<Expr, String> {
        let mut e = self.parse_atom()?;
        if *self.peek() == Tok::Dot {
            self.next();
            let path = self.parse_attrpath()?;
            let default = if *self.peek() == Tok::KwOr {
                self.next();
                Some(Box::new(self.parse_select()?))
            } else {
                None
            };
            e = Expr::Select { base: Box::new(e), path, default };
        }
        Ok(e)
    }

    fn parse_attrpath(&mut self) -> Result<Vec<AttrSeg>, String> {
        let mut path = vec![self.parse_attr()?];
        while *self.peek() == Tok::Dot {
            self.next();
            path.push(self.parse_attr()?);
        }
        Ok(path)
    }

    fn parse_attr(&mut self) -> Result<AttrSeg, String> {
        match self.peek().clone() {
            Tok::Ident(s) => {
                self.next();
                Ok(AttrSeg::Static(s))
            }
            Tok::KwOr => {
                self.next();
                Ok(AttrSeg::Static("or".to_string()))
            }
            Tok::KwRec => {
                self.next();
                Ok(AttrSeg::Static("rec".to_string()))
            }
            Tok::StrStart(false) => {
                if let Expr::Str { parts, .. } = self.parse_string()? {
                    if parts.len() == 1 {
                        if let StrPart::Lit(s) = &parts[0] {
                            return Ok(AttrSeg::Static(s.clone()));
                        }
                    }
                    Ok(AttrSeg::Dynamic(Expr::Str { indented: false, parts }))
                } else {
                    unreachable!()
                }
            }
            Tok::InterpOpen => {
                self.next();
                let ex = self.parse_expr()?;
                self.expect(&Tok::RBrace, "expected '}' in dynamic attribute")?;
                Ok(AttrSeg::Dynamic(ex))
            }
            other => Err(format!("expected attribute name, found {other:?}")),
        }
    }

    fn parse_atom(&mut self) -> Result<Expr, String> {
        match self.peek().clone() {
            Tok::Int(v) => {
                self.next();
                Ok(Expr::Int(v))
            }
            Tok::Float(v) => {
                self.next();
                Ok(Expr::Float(v))
            }
            Tok::Ident(s) => {
                self.next();
                Ok(Expr::Var(s))
            }
            Tok::Path(p) => {
                self.next();
                Ok(Expr::Path(p))
            }
            Tok::StrStart(_) => self.parse_string(),
            Tok::LParen => {
                self.next();
                let inner = self.parse_expr()?;
                self.expect(&Tok::RParen, "expected ')'")?;
                Ok(inner)
            }
            Tok::LBracket => {
                self.next();
                let mut elems = Vec::new();
                while *self.peek() != Tok::RBracket {
                    elems.push(self.parse_select()?);
                }
                self.expect(&Tok::RBracket, "expected ']'")?;
                Ok(Expr::List(elems))
            }
            Tok::KwRec => {
                self.next();
                self.expect(&Tok::LBrace, "expected '{' after 'rec'")?;
                let bindings = self.parse_bindings(false)?;
                self.expect(&Tok::RBrace, "expected '}' after rec attrset")?;
                Ok(Expr::AttrSet { rec: true, bindings })
            }
            Tok::LBrace => {
                self.next();
                let bindings = self.parse_bindings(false)?;
                self.expect(&Tok::RBrace, "expected '}' after attrset")?;
                Ok(Expr::AttrSet { rec: false, bindings })
            }
            other => Err(format!("syntax error: unexpected token {other:?}")),
        }
    }

    fn parse_string(&mut self) -> Result<Expr, String> {
        let indented = match self.next() {
            Tok::StrStart(ind) => ind,
            other => return Err(format!("expected string start, found {other:?}")),
        };
        let mut parts = Vec::new();
        loop {
            match self.peek().clone() {
                Tok::StrLit(s) => {
                    self.next();
                    parts.push(StrPart::Lit(s));
                }
                Tok::InterpOpen => {
                    self.next();
                    let ex = self.parse_expr()?;
                    self.expect(&Tok::StrEnd, "expected '}' closing interpolation")?;
                    parts.push(StrPart::Interp(Box::new(ex)));
                }
                Tok::StrEnd => {
                    self.next();
                    break;
                }
                other => return Err(format!("unexpected token inside string: {other:?}")),
            }
        }
        Ok(Expr::Str { indented, parts })
    }

    fn parse_bindings(&mut self, stop_at_in: bool) -> Result<Vec<Binding>, String> {
        let mut out = Vec::new();
        loop {
            if stop_at_in && *self.peek() == Tok::KwIn {
                break;
            }
            if !stop_at_in && *self.peek() == Tok::RBrace {
                break;
            }
            if *self.peek() == Tok::KwInherit {
                self.next();
                let from = if *self.peek() == Tok::LParen {
                    self.next();
                    let ex = self.parse_expr()?;
                    self.expect(&Tok::RParen, "expected ')' after inherit source")?;
                    Some(ex)
                } else {
                    None
                };
                let mut names = Vec::new();
                while *self.peek() != Tok::Semi {
                    match self.next() {
                        Tok::Ident(s) => names.push(s),
                        Tok::KwOr => names.push("or".into()),
                        Tok::StrStart(false) => {
                            // Allow simple quoted names
                            if let Tok::StrLit(lit) = self.peek().clone() {
                                self.next();
                                self.expect(&Tok::StrEnd, "expected end quote")?;
                                names.push(lit);
                            } else {
                                return Err("invalid string in inherit".into());
                            }
                        }
                        other => return Err(format!("expected identifier in inherit, found {other:?}")),
                    }
                }
                self.expect(&Tok::Semi, "expected ';' after inherit")?;
                out.push(Binding::Inherit(from, names));
                continue;
            }
            let path = self.parse_attrpath()?;
            self.expect(&Tok::Assign, "expected '=' in binding")?;
            let val = self.parse_expr()?;
            self.expect(&Tok::Semi, "expected ';' after binding value")?;
            out.push(Binding::AttrPath(path, val));
        }
        Ok(out)
    }
}

fn format_ast(e: &Expr, depth: usize) -> String {
    if depth > 4 {
        return "...".into();
    }
    match e {
        Expr::Int(v) => format!("Int({v})"),
        Expr::Float(v) => format!("Float({v})"),
        Expr::Var(s) => format!("Var({s})"),
        Expr::Path(p) => format!("Path({p})"),
        Expr::Str { indented, parts } => {
            format!("Str(indented={indented}, parts={})", parts.len())
        }
        Expr::List(xs) => format!("List([{}])", xs.len()),
        Expr::AttrSet { rec, bindings } => {
            format!("AttrSet(rec={rec}, bindings={})", bindings.len())
        }
        Expr::Let { bindings, body } => {
            format!("Let(bindings={}, in={})", bindings.len(), format_ast(body, depth + 1))
        }
        Expr::With { ns, body } => {
            format!("With({}, {})", format_ast(ns, depth + 1), format_ast(body, depth + 1))
        }
        Expr::Assert { cond, body } => {
            format!("Assert({}, {})", format_ast(cond, depth + 1), format_ast(body, depth + 1))
        }
        Expr::If { cond, then_b, else_b } => {
            format!(
                "If({}, {}, {})",
                format_ast(cond, depth + 1),
                format_ast(then_b, depth + 1),
                format_ast(else_b, depth + 1)
            )
        }
        Expr::Lambda { pat, body } => {
            let pstr = match pat {
                Pattern::Ident(s) => s.clone(),
                Pattern::Formals { fields, .. } => format!("{{{} fields}}", fields.len()),
            };
            format!("Lambda({pstr}: {})", format_ast(body, depth + 1))
        }
        Expr::App(f, a) => {
            format!("App({}, {})", format_ast(f, depth + 1), format_ast(a, depth + 1))
        }
        Expr::Select { base, path, .. } => {
            let p = path
                .iter()
                .map(|seg| match seg {
                    AttrSeg::Static(s) => s.clone(),
                    AttrSeg::Dynamic(_) => "${...}".into(),
                })
                .collect::<Vec<_>>()
                .join(".");
            format!("Select({}.{p})", format_ast(base, depth + 1))
        }
        Expr::HasAttr { base, .. } => format!("HasAttr({}?...)", format_ast(base, depth + 1)),
        Expr::Not(x) => format!("Not({})", format_ast(x, depth + 1)),
        Expr::Neg(x) => format!("Neg({})", format_ast(x, depth + 1)),
        Expr::Bin(op, a, b) => format!(
            "Bin({op:?}, {}, {})",
            format_ast(a, depth + 1),
            format_ast(b, depth + 1)
        ),
    }
}

// ============================================================================
// Lazy Call-By-Need Runtime VM
// ============================================================================

type ThunkRef = Rc<RefCell<ThunkState>>;
type EnvRef = Rc<EnvFrame>;

#[derive(Clone)]
struct EnvFrame {
    vars: BTreeMap<String, ThunkRef>,
    with_scopes: Vec<ThunkRef>,
    parent: Option<EnvRef>,
}

enum ThunkState {
    Unevaluated(Expr, EnvRef),
    Blackholed,
    Evaluated(Val),
}

#[derive(Clone)]
enum BuiltinFn {
    Id(&'static str, usize, Vec<Val>),
}

#[derive(Clone)]
enum Val {
    Int(i64),
    Float(f64),
    Bool(bool),
    Null,
    Str(String),
    Path(String),
    List(Vec<ThunkRef>),
    Attrs(BTreeMap<String, ThunkRef>),
    Closure {
        pat: Pattern,
        body: Expr,
        env: EnvRef,
    },
    Builtin(BuiltinFn),
}

impl Val {
    fn type_name(&self) -> &'static str {
        match self {
            Val::Int(_) => "int",
            Val::Float(_) => "float",
            Val::Bool(_) => "bool",
            Val::Null => "null",
            Val::Str(_) => "string",
            Val::Path(_) => "path",
            Val::List(_) => "list",
            Val::Attrs(_) => "set",
            Val::Closure { .. } | Val::Builtin(_) => "lambda",
        }
    }
}

struct EvalCtx {
    steps: usize,
    depth: usize,
    trace_log: Vec<String>,
    eval_steps: Vec<String>,
}

impl EvalCtx {
    fn new() -> Self {
        Self {
            steps: 0,
            depth: 0,
            trace_log: Vec::new(),
            eval_steps: Vec::new(),
        }
    }

    fn tick(&mut self, msg: impl FnOnce() -> String) -> Result<(), String> {
        self.steps += 1;
        if self.steps > MAX_STEPS {
            return Err("error: evaluation exceeded 50,000 steps (guard against runaway recursion)".into());
        }
        if self.eval_steps.len() < 40 {
            self.eval_steps.push(msg());
        }
        Ok(())
    }

    fn enter(&mut self) -> Result<(), String> {
        self.depth += 1;
        if self.depth > MAX_DEPTH {
            return Err("error: evaluation stack overflow (infinite recursion?)".into());
        }
        Ok(())
    }

    fn leave(&mut self) {
        self.depth = self.depth.saturating_sub(1);
    }
}

fn eager_thunk(v: Val) -> ThunkRef {
    Rc::new(RefCell::new(ThunkState::Evaluated(v)))
}

fn lazy_thunk(e: Expr, env: EnvRef) -> ThunkRef {
    Rc::new(RefCell::new(ThunkState::Unevaluated(e, env)))
}

fn force(thunk: &ThunkRef, ctx: &mut EvalCtx) -> Result<Val, String> {
    {
        let st = thunk.borrow();
        match &*st {
            ThunkState::Evaluated(v) => return Ok(v.clone()),
            ThunkState::Blackholed => {
                return Err("error: infinite recursion encountered".into());
            }
            ThunkState::Unevaluated(_, _) => {}
        }
    }
    let (expr, env) = match std::mem::replace(&mut *thunk.borrow_mut(), ThunkState::Blackholed) {
        ThunkState::Unevaluated(e, env) => (e, env),
        _ => unreachable!(),
    };
    let val = eval(&expr, &env, ctx)?;
    *thunk.borrow_mut() = ThunkState::Evaluated(val.clone());
    Ok(val)
}

fn lookup_var(name: &str, env: &EnvRef, ctx: &mut EvalCtx) -> Result<ThunkRef, String> {
    let mut cur: Option<&EnvRef> = Some(env);
    while let Some(frame) = cur {
        if let Some(t) = frame.vars.get(name) {
            return Ok(t.clone());
        }
        cur = frame.parent.as_ref();
    }
    // Check `with` scopes from innermost outward
    let mut cur_w: Option<&EnvRef> = Some(env);
    while let Some(frame) = cur_w {
        for ns_thunk in frame.with_scopes.iter().rev() {
            let ns_val = force(ns_thunk, ctx)?;
            if let Val::Attrs(map) = ns_val {
                if let Some(found) = map.get(name) {
                    return Ok(found.clone());
                }
            } else {
                return Err(format!("error: value is a {} while a set was expected in 'with'", ns_val.type_name()));
            }
        }
        cur_w = frame.parent.as_ref();
    }
    Err(format!("error: undefined variable '{name}'"))
}

fn build_attrset(
    rec: bool,
    bindings: &[Binding],
    parent_env: &EnvRef,
    ctx: &mut EvalCtx,
) -> Result<BTreeMap<String, ThunkRef>, String> {
    // Evaluate dynamic keys/inherit sources against parent_env (or rec_env)
    let placeholder_vars: Rc<RefCell<Option<EnvRef>>> = Rc::new(RefCell::new(None));
    let mut target_env = Rc::new(EnvFrame {
        vars: BTreeMap::new(),
        with_scopes: Vec::new(),
        parent: Some(parent_env.clone()),
    });

    // If rec, evaluate RHS in the finalized attrset environment
    let mut map: BTreeMap<String, ThunkRef> = BTreeMap::new();
    let mut pending_merge: Vec<(Vec<String>, ThunkRef)> = Vec::new();

    for b in bindings {
        match b {
            Binding::Inherit(src, names) => {
                for name in names {
                    let th = if let Some(src_expr) = src {
                        let sel = Expr::Select {
                            base: Box::new(src_expr.clone()),
                            path: vec![AttrSeg::Static(name.clone())],
                            default: None,
                        };
                        lazy_thunk(sel, parent_env.clone())
                    } else {
                        lookup_var(name, parent_env, ctx)?
                    };
                    pending_merge.push((vec![name.clone()], th));
                }
            }
            Binding::AttrPath(path, val_expr) => {
                let mut key_parts = Vec::with_capacity(path.len());
                for seg in path {
                    match seg {
                        AttrSeg::Static(s) => key_parts.push(s.clone()),
                        AttrSeg::Dynamic(d) => {
                            let kv = eval(d, parent_env, ctx)?;
                            match kv {
                                Val::Str(s) => key_parts.push(s),
                                Val::Null => continue,
                                other => return Err(format!("error: attribute name must be string, got {}", other.type_name())),
                            }
                        }
                    }
                }
                if !key_parts.is_empty() {
                    let th = lazy_thunk(val_expr.clone(), parent_env.clone());
                    pending_merge.push((key_parts, th));
                }
            }
        }
    }

    // Build nested attrset tree from dotted paths
    for (parts, th) in pending_merge {
        insert_nested(&mut map, &parts, th)?;
    }

    if rec {
        let rec_env = Rc::new(EnvFrame {
            vars: map.clone(),
            with_scopes: Vec::new(),
            parent: Some(parent_env.clone()),
        });
        *placeholder_vars.borrow_mut() = Some(rec_env.clone());
        rebind_map_env(&map, &rec_env);
        target_env = rec_env;
    }
    let _ = target_env;
    Ok(map)
}

fn rebind_map_env(map: &BTreeMap<String, ThunkRef>, new_env: &EnvRef) {
    for th in map.values() {
        let mut st = th.borrow_mut();
        if let ThunkState::Unevaluated(_, ref mut e) = *st {
            *e = new_env.clone();
        }
    }
}

fn insert_nested(map: &mut BTreeMap<String, ThunkRef>, parts: &[String], th: ThunkRef) -> Result<(), String> {
    if parts.len() == 1 {
        let key = &parts[0];
        if map.contains_key(key) {
            // Merge if both are evaluated attrsets, else check duplicate
            if let Some(existing) = map.get(key) {
                let is_attr_existing = matches!(&*existing.borrow(), ThunkState::Evaluated(Val::Attrs(_)));
                let is_attr_new = matches!(&*th.borrow(), ThunkState::Evaluated(Val::Attrs(_)));
                if !is_attr_existing && !is_attr_new {
                    return Err(format!("error: attribute '{key}' already defined"));
                }
            }
        }
        map.insert(key.clone(), th);
        return Ok(());
    }
    let head = &parts[0];
    let entry = map.entry(head.clone()).or_insert_with(|| eager_thunk(Val::Attrs(BTreeMap::new())));
    let mut sub = {
        let st = entry.borrow();
        match &*st {
            ThunkState::Evaluated(Val::Attrs(m)) => m.clone(),
            _ => return Err(format!("error: attribute '{head}' cannot merge into non-attrset")),
        }
    };
    insert_nested(&mut sub, &parts[1..], th)?;
    *entry.borrow_mut() = ThunkState::Evaluated(Val::Attrs(sub));
    Ok(())
}

fn build_let_env(bindings: &[Binding], parent_env: &EnvRef, ctx: &mut EvalCtx) -> Result<EnvRef, String> {
    let mut map = BTreeMap::new();
    for b in bindings {
        match b {
            Binding::Inherit(src, names) => {
                for name in names {
                    let th = if let Some(src_expr) = src {
                        let sel = Expr::Select {
                            base: Box::new(src_expr.clone()),
                            path: vec![AttrSeg::Static(name.clone())],
                            default: None,
                        };
                        lazy_thunk(sel, parent_env.clone())
                    } else {
                        // Defer lookup to let-env so mutual inherit works cleanly or parent lookup
                        lookup_var(name, parent_env, ctx).unwrap_or_else(|_| lazy_thunk(Expr::Var(name.clone()), parent_env.clone()))
                    };
                    insert_nested(&mut map, &[name.clone()], th)?;
                }
            }
            Binding::AttrPath(path, val_expr) => {
                let mut key_parts = Vec::with_capacity(path.len());
                for seg in path {
                    match seg {
                        AttrSeg::Static(s) => key_parts.push(s.clone()),
                        AttrSeg::Dynamic(d) => match eval(d, parent_env, ctx)? {
                            Val::Str(s) => key_parts.push(s),
                            other => return Err(format!("error: dynamic let key must be string, got {}", other.type_name())),
                        },
                    }
                }
                insert_nested(&mut map, &key_parts, lazy_thunk(val_expr.clone(), parent_env.clone()))?;
            }
        }
    }
    let let_env = Rc::new(EnvFrame {
        vars: map.clone(),
        with_scopes: Vec::new(),
        parent: Some(parent_env.clone()),
    });
    rebind_map_env(&let_env.vars, &let_env);
    Ok(let_env)
}

fn strip_indented_string(parts: &[StrPart], env: &EnvRef, ctx: &mut EvalCtx) -> Result<String, String> {
    // Evaluate raw pieces preserving indentation markers; find min common indent across non-empty lines
    let mut combined = String::new();
    for p in parts {
        match p {
            StrPart::Lit(s) => combined.push_str(s),
            StrPart::Interp(ex) => {
                let v = eval(ex, env, ctx)?;
                combined.push_str(&val_to_string(&v, ctx)?);
            }
        }
    }
    let trimmed_first = combined.strip_prefix('\n').unwrap_or(&combined);
    let lines: Vec<&str> = trimmed_first.split('\n').collect();
    let min_indent = lines
        .iter()
        .filter(|l| !l.trim().is_empty())
        .map(|l| l.bytes().take_while(|&b| b == b' ').count())
        .min()
        .unwrap_or(0);
    let mut out = String::new();
    for (idx, line) in lines.iter().enumerate() {
        if idx > 0 {
            out.push('\n');
        }
        if line.len() >= min_indent && line.bytes().take(min_indent).all(|b| b == b' ') {
            out.push_str(&line[min_indent..]);
        } else {
            out.push_str(line.trim_start_matches(' '));
        }
    }
    Ok(out)
}

fn eval(expr: &Expr, env: &EnvRef, ctx: &mut EvalCtx) -> Result<Val, String> {
    ctx.enter()?;
    let res = eval_inner(expr, env, ctx);
    ctx.leave();
    res
}

fn eval_inner(expr: &Expr, env: &EnvRef, ctx: &mut EvalCtx) -> Result<Val, String> {
    match expr {
        Expr::Int(v) => Ok(Val::Int(*v)),
        Expr::Float(v) => Ok(Val::Float(*v)),
        Expr::Path(p) => Ok(Val::Path(p.clone())),
        Expr::Var(name) => {
            let th = lookup_var(name, env, ctx)?;
            force(&th, ctx)
        }
        Expr::Str { indented, parts } => {
            if *indented {
                Ok(Val::Str(strip_indented_string(parts, env, ctx)?))
            } else {
                let mut out = String::new();
                for p in parts {
                    match p {
                        StrPart::Lit(s) => out.push_str(s),
                        StrPart::Interp(ex) => {
                            let v = eval(ex, env, ctx)?;
                            out.push_str(&val_to_string(&v, ctx)?);
                        }
                    }
                }
                Ok(Val::Str(out))
            }
        }
        Expr::List(elems) => Ok(Val::List(
            elems.iter().map(|e| lazy_thunk(e.clone(), env.clone())).collect(),
        )),
        Expr::AttrSet { rec, bindings } => {
            ctx.tick(|| format!("eval attrset (rec={rec}, {} bindings)", bindings.len()))?;
            Ok(Val::Attrs(build_attrset(*rec, bindings, env, ctx)?))
        }
        Expr::Let { bindings, body } => {
            ctx.tick(|| format!("eval let ({} bindings)", bindings.len()))?;
            let let_env = build_let_env(bindings, env, ctx)?;
            eval(body, &let_env, ctx)
        }
        Expr::With { ns, body } => {
            let ns_th = lazy_thunk((**ns).clone(), env.clone());
            let next_env = Rc::new(EnvFrame {
                vars: BTreeMap::new(),
                with_scopes: vec![ns_th],
                parent: Some(env.clone()),
            });
            eval(body, &next_env, ctx)
        }
        Expr::Assert { cond, body } => {
            let cv = eval(cond, env, ctx)?;
            match cv {
                Val::Bool(true) => eval(body, env, ctx),
                Val::Bool(false) => Err("error: assertion failed".into()),
                other => Err(format!("error: assert expected bool, got {}", other.type_name())),
            }
        }
        Expr::If { cond, then_b, else_b } => {
            let cv = eval(cond, env, ctx)?;
            match cv {
                Val::Bool(true) => eval(then_b, env, ctx),
                Val::Bool(false) => eval(else_b, env, ctx),
                other => Err(format!("error: 'if' condition must be bool, got {}", other.type_name())),
            }
        }
        Expr::Lambda { pat, body } => Ok(Val::Closure {
            pat: pat.clone(),
            body: (**body).clone(),
            env: env.clone(),
        }),
        Expr::App(fun_e, arg_e) => {
            let fv = eval(fun_e, env, ctx)?;
            let arg_th = lazy_thunk((**arg_e).clone(), env.clone());
            apply_thunk(fv, arg_th, ctx)
        }
        Expr::Select { base, path, default } => {
            let mut cur = eval(base, env, ctx)?;
            for (idx, seg) in path.iter().enumerate() {
                let key = match seg {
                    AttrSeg::Static(s) => s.clone(),
                    AttrSeg::Dynamic(d) => match eval(d, env, ctx)? {
                        Val::Str(s) => s,
                        other => return Err(format!("error: dynamic attr must be string, got {}", other.type_name())),
                    },
                };
                match cur {
                    Val::Attrs(ref map) => {
                        if let Some(th) = map.get(&key) {
                            if idx + 1 == path.len() {
                                return force(th, ctx);
                            }
                            cur = force(th, ctx)?;
                        } else if let Some(def) = default {
                            return eval(def, env, ctx);
                        } else {
                            return Err(format!("error: attribute '{key}' missing"));
                        }
                    }
                    other => {
                        if let Some(def) = default {
                            return eval(def, env, ctx);
                        }
                        return Err(format!("error: expected a set when selecting '.{key}', got {}", other.type_name()));
                    }
                }
            }
            Ok(cur)
        }
        Expr::HasAttr { base, path } => {
            let mut cur = eval(base, env, ctx)?;
            for (idx, seg) in path.iter().enumerate() {
                let key = match seg {
                    AttrSeg::Static(s) => s.clone(),
                    AttrSeg::Dynamic(d) => match eval(d, env, ctx)? {
                        Val::Str(s) => s,
                        _ => return Ok(Val::Bool(false)),
                    },
                };
                match cur {
                    Val::Attrs(ref map) => {
                        if let Some(th) = map.get(&key) {
                            if idx + 1 == path.len() {
                                return Ok(Val::Bool(true));
                            }
                            cur = force(th, ctx)?;
                        } else {
                            return Ok(Val::Bool(false));
                        }
                    }
                    _ => return Ok(Val::Bool(false)),
                }
            }
            Ok(Val::Bool(true))
        }
        Expr::Not(x) => match eval(x, env, ctx)? {
            Val::Bool(b) => Ok(Val::Bool(!b)),
            other => Err(format!("error: unary '!' requires bool, got {}", other.type_name())),
        },
        Expr::Neg(x) => match eval(x, env, ctx)? {
            Val::Int(n) => Ok(Val::Int(-n)),
            Val::Float(f) => Ok(Val::Float(-f)),
            other => Err(format!("error: unary '-' requires number, got {}", other.type_name())),
        },
        Expr::Bin(op, lhs_e, rhs_e) => eval_bin(*op, lhs_e, rhs_e, env, ctx),
    }
}

fn eval_bin(op: BinOp, lhs_e: &Expr, rhs_e: &Expr, env: &EnvRef, ctx: &mut EvalCtx) -> Result<Val, String> {
    // Lazy boolean operators short-circuit cleanly
    match op {
        BinOp::And => {
            return match eval(lhs_e, env, ctx)? {
                Val::Bool(false) => Ok(Val::Bool(false)),
                Val::Bool(true) => match eval(rhs_e, env, ctx)? {
                    Val::Bool(b) => Ok(Val::Bool(b)),
                    other => Err(format!("error: '&&' requires bool, got {}", other.type_name())),
                },
                other => Err(format!("error: '&&' requires bool, got {}", other.type_name())),
            };
        }
        BinOp::Or => {
            return match eval(lhs_e, env, ctx)? {
                Val::Bool(true) => Ok(Val::Bool(true)),
                Val::Bool(false) => match eval(rhs_e, env, ctx)? {
                    Val::Bool(b) => Ok(Val::Bool(b)),
                    other => Err(format!("error: '||' requires bool, got {}", other.type_name())),
                },
                other => Err(format!("error: '||' requires bool, got {}", other.type_name())),
            };
        }
        BinOp::Imply => {
            return match eval(lhs_e, env, ctx)? {
                Val::Bool(false) => Ok(Val::Bool(true)),
                Val::Bool(true) => match eval(rhs_e, env, ctx)? {
                    Val::Bool(b) => Ok(Val::Bool(b)),
                    other => Err(format!("error: '->' requires bool, got {}", other.type_name())),
                },
                other => Err(format!("error: '->' requires bool, got {}", other.type_name())),
            };
        }
        _ => {}
    }

    let lv = eval(lhs_e, env, ctx)?;
    let rv = eval(rhs_e, env, ctx)?;
    match op {
        BinOp::Add => match (lv, rv) {
            (Val::Int(a), Val::Int(b)) => Ok(Val::Int(a.saturating_add(b))),
            (Val::Float(a), Val::Float(b)) => Ok(Val::Float(a + b)),
            (Val::Int(a), Val::Float(b)) => Ok(Val::Float((a as f64) + b)),
            (Val::Float(a), Val::Int(b)) => Ok(Val::Float(a + (b as f64))),
            (Val::Str(a), Val::Str(b)) => Ok(Val::Str(format!("{a}{b}"))),
            (Val::Path(a), Val::Str(b)) => Ok(Val::Path(format!("{a}{b}"))),
            (a, b) => Err(format!("error: cannot add {} and {}", a.type_name(), b.type_name())),
        },
        BinOp::Sub => match (lv, rv) {
            (Val::Int(a), Val::Int(b)) => Ok(Val::Int(a.saturating_sub(b))),
            (Val::Float(a), Val::Float(b)) => Ok(Val::Float(a - b)),
            (Val::Int(a), Val::Float(b)) => Ok(Val::Float((a as f64) - b)),
            (Val::Float(a), Val::Int(b)) => Ok(Val::Float(a - (b as f64))),
            (a, b) => Err(format!("error: cannot subtract {} and {}", a.type_name(), b.type_name())),
        },
        BinOp::Mul => match (lv, rv) {
            (Val::Int(a), Val::Int(b)) => Ok(Val::Int(a.saturating_mul(b))),
            (Val::Float(a), Val::Float(b)) => Ok(Val::Float(a * b)),
            (Val::Int(a), Val::Float(b)) => Ok(Val::Float((a as f64) * b)),
            (Val::Float(a), Val::Int(b)) => Ok(Val::Float(a * (b as f64))),
            (a, b) => Err(format!("error: cannot multiply {} and {}", a.type_name(), b.type_name())),
        },
        BinOp::Div => match (lv, rv) {
            (Val::Int(_), Val::Int(0)) => Err("error: division by zero".into()),
            (Val::Int(a), Val::Int(b)) => Ok(Val::Int(a / b)),
            (Val::Float(a), Val::Float(b)) => Ok(Val::Float(a / b)),
            (Val::Int(a), Val::Float(b)) => Ok(Val::Float((a as f64) / b)),
            (Val::Float(a), Val::Int(b)) => Ok(Val::Float(a / (b as f64))),
            (a, b) => Err(format!("error: cannot divide {} and {}", a.type_name(), b.type_name())),
        },
        BinOp::Concat => match (lv, rv) {
            (Val::List(mut a), Val::List(b)) => {
                a.extend(b);
                Ok(Val::List(a))
            }
            (a, b) => Err(format!("error: '++' expects two lists, got {} and {}", a.type_name(), b.type_name())),
        },
        BinOp::Update => match (lv, rv) {
            (Val::Attrs(mut a), Val::Attrs(b)) => {
                for (k, v) in b {
                    a.insert(k, v);
                }
                Ok(Val::Attrs(a))
            }
            (a, b) => Err(format!("error: '//' expects two sets, got {} and {}", a.type_name(), b.type_name())),
        },
        BinOp::Eq => Ok(Val::Bool(vals_eq(&lv, &rv, ctx)?)),
        BinOp::Neq => Ok(Val::Bool(!vals_eq(&lv, &rv, ctx)?)),
        BinOp::Lt | BinOp::Lte | BinOp::Gt | BinOp::Gte => {
            let ord = cmp_vals(&lv, &rv)?;
            Ok(Val::Bool(match op {
                BinOp::Lt => ord.is_lt(),
                BinOp::Lte => ord.is_le(),
                BinOp::Gt => ord.is_gt(),
                _ => ord.is_ge(),
            }))
        }
        BinOp::And | BinOp::Or | BinOp::Imply => unreachable!(),
    }
}

fn vals_eq(a: &Val, b: &Val, ctx: &mut EvalCtx) -> Result<bool, String> {
    match (a, b) {
        (Val::Int(x), Val::Int(y)) => Ok(x == y),
        (Val::Float(x), Val::Float(y)) => Ok(x == y),
        (Val::Int(x), Val::Float(y)) => Ok((*x as f64) == *y),
        (Val::Float(x), Val::Int(y)) => Ok(*x == (*y as f64)),
        (Val::Bool(x), Val::Bool(y)) => Ok(x == y),
        (Val::Null, Val::Null) => Ok(true),
        (Val::Str(x), Val::Str(y)) => Ok(x == y),
        (Val::Path(x), Val::Path(y)) => Ok(x == y),
        (Val::List(xs), Val::List(ys)) => {
            if xs.len() != ys.len() {
                return Ok(false);
            }
            for (xt, yt) in xs.iter().zip(ys.iter()) {
                let xv = force(xt, ctx)?;
                let yv = force(yt, ctx)?;
                if !vals_eq(&xv, &yv, ctx)? {
                    return Ok(false);
                }
            }
            Ok(true)
        }
        (Val::Attrs(xs), Val::Attrs(ys)) => {
            if xs.len() != ys.len() {
                return Ok(false);
            }
            for (k, xt) in xs {
                let Some(yt) = ys.get(k) else {
                    return Ok(false);
                };
                let xv = force(xt, ctx)?;
                let yv = force(yt, ctx)?;
                if !vals_eq(&xv, &yv, ctx)? {
                    return Ok(false);
                }
            }
            Ok(true)
        }
        _ => Ok(false),
    }
}

fn cmp_vals(a: &Val, b: &Val) -> Result<std::cmp::Ordering, String> {
    match (a, b) {
        (Val::Int(x), Val::Int(y)) => Ok(x.cmp(y)),
        (Val::Float(x), Val::Float(y)) => x.partial_cmp(y).ok_or_else(|| "NaN comparison".into()),
        (Val::Int(x), Val::Float(y)) => (*x as f64).partial_cmp(y).ok_or_else(|| "NaN comparison".into()),
        (Val::Float(x), Val::Int(y)) => x.partial_cmp(&(*y as f64)).ok_or_else(|| "NaN comparison".into()),
        (Val::Str(x), Val::Str(y)) => Ok(x.cmp(y)),
        _ => Err(format!("error: cannot compare {} and {}", a.type_name(), b.type_name())),
    }
}

fn apply_thunk(fun_val: Val, arg_thunk: ThunkRef, ctx: &mut EvalCtx) -> Result<Val, String> {
    ctx.tick(|| "apply function".into())?;
    match fun_val {
        Val::Closure { pat, body, env } => {
            let mut next_vars = BTreeMap::new();
            match pat {
                Pattern::Ident(name) => {
                    next_vars.insert(name, arg_thunk);
                }
                Pattern::Formals { fields, ellipsis, bind } => {
                    let arg_val = force(&arg_thunk, ctx)?;
                    let map = match arg_val {
                        Val::Attrs(m) => m,
                        other => {
                            return Err(format!(
                                "error: function expected a set, got {}",
                                other.type_name()
                            ));
                        }
                    };
                    if let Some(ref bname) = bind {
                        next_vars.insert(bname.clone(), eager_thunk(Val::Attrs(map.clone())));
                    }
                    let mut expected_names = Vec::with_capacity(fields.len());
                    for f in &fields {
                        expected_names.push(f.name.as_str());
                        if let Some(val_th) = map.get(&f.name) {
                            next_vars.insert(f.name.clone(), val_th.clone());
                        } else if let Some(ref def_expr) = f.default {
                            // Evaluates default lazily against parameter frame
                            next_vars.insert(f.name.clone(), lazy_thunk(def_expr.clone(), env.clone()));
                        } else {
                            return Err(format!(
                                "error: function called without required argument '{}'",
                                f.name
                            ));
                        }
                    }
                    if !ellipsis {
                        for k in map.keys() {
                            if !expected_names.contains(&k.as_str()) {
                                return Err(format!("error: function called with unexpected argument '{k}'"));
                            }
                        }
                    }
                }
            }
            let call_env = Rc::new(EnvFrame {
                vars: next_vars,
                with_scopes: Vec::new(),
                parent: Some(env),
            });
            rebind_map_env(&call_env.vars, &call_env);
            eval(&body, &call_env, ctx)
        }
        Val::Builtin(BuiltinFn::Id(name, arity, mut args)) => {
            let forced_arg = if matches!(name, "seq" | "trace" | "deepSeq") && args.is_empty() {
                force(&arg_thunk, ctx)?
            } else {
                // Most builtins force needed args when invoked at full arity
                force(&arg_thunk, ctx)?
            };
            args.push(forced_arg);
            if args.len() < arity {
                Ok(Val::Builtin(BuiltinFn::Id(name, arity, args)))
            } else {
                exec_builtin(name, &args, ctx)
            }
        }
        other => Err(format!("error: attempt to call something which is not a function but a {}", other.type_name())),
    }
}

fn val_to_string(v: &Val, ctx: &mut EvalCtx) -> Result<String, String> {
    match v {
        Val::Str(s) => Ok(s.clone()),
        Val::Int(i) => Ok(i.to_string()),
        Val::Float(f) => Ok(format!("{f}")),
        Val::Path(p) => Ok(p.clone()),
        Val::Bool(true) => Ok("1".into()),
        Val::Bool(false) | Val::Null => Ok("".into()),
        Val::List(xs) => {
            let mut parts = Vec::with_capacity(xs.len());
            for th in xs {
                let item = force(th, ctx)?;
                parts.push(val_to_string(&item, ctx)?);
            }
            Ok(parts.join(" "))
        }
        Val::Attrs(m) => {
            if let Some(out) = m.get("outPath") {
                let ov = force(out, ctx)?;
                return val_to_string(&ov, ctx);
            }
            if let Some(t) = m.get("__toString") {
                let fv = force(t, ctx)?;
                let sv = apply_thunk(fv, eager_thunk(Val::Attrs(m.clone())), ctx)?;
                return val_to_string(&sv, ctx);
            }
            Err("error: cannot coerce a set to a string".into())
        }
        Val::Closure { .. } | Val::Builtin(_) => Err("error: cannot coerce a function to a string".into()),
    }
}

fn pretty_val(v: &Val, ctx: &mut EvalCtx, depth: usize) -> Result<String, String> {
    if depth > 12 {
        return Ok("<nested>".into());
    }
    match v {
        Val::Int(i) => Ok(i.to_string()),
        Val::Float(f) => Ok(format!("{f}")),
        Val::Bool(b) => Ok(if *b { "true" } else { "false" }.into()),
        Val::Null => Ok("null".into()),
        Val::Str(s) => Ok(format!("\"{}\"", escape_nix_str(s))),
        Val::Path(p) => Ok(p.clone()),
        Val::Closure { .. } | Val::Builtin(_) => Ok("<LAMBDA>".into()),
        Val::List(xs) => {
            if xs.is_empty() {
                return Ok("[ ]".into());
            }
            let mut items = Vec::with_capacity(xs.len());
            for th in xs {
                let iv = force(th, ctx)?;
                items.push(pretty_val(&iv, ctx, depth + 1)?);
            }
            Ok(format!("[ {} ]", items.join(" ")))
        }
        Val::Attrs(map) => {
            if map.is_empty() {
                return Ok("{ }".into());
            }
            let mut pairs = Vec::with_capacity(map.len());
            for (k, th) in map {
                let av = force(th, ctx)?;
                pairs.push(format!("{k} = {};", pretty_val(&av, ctx, depth + 1)?));
            }
            Ok(format!("{{ {} }}", pairs.join(" ")))
        }
    }
}

fn to_json_val(v: &Val, ctx: &mut EvalCtx, depth: usize) -> Result<String, String> {
    if depth > 16 {
        return Err("error: recursion limit in builtins.toJSON".into());
    }
    match v {
        Val::Int(i) => Ok(i.to_string()),
        Val::Float(f) => Ok(format!("{f}")),
        Val::Bool(b) => Ok(if *b { "true" } else { "false" }.into()),
        Val::Null => Ok("null".into()),
        Val::Str(s) => Ok(format!("\"{}\"", escape_json(s))),
        Val::Path(p) => Ok(format!("\"{}\"", escape_json(p))),
        Val::List(xs) => {
            let mut out = Vec::with_capacity(xs.len());
            for th in xs {
                let item = force(th, ctx)?;
                out.push(to_json_val(&item, ctx, depth + 1)?);
            }
            Ok(format!("[{}]", out.join(",")))
        }
        Val::Attrs(map) => {
            let mut out = Vec::with_capacity(map.len());
            for (k, th) in map {
                let item = force(th, ctx)?;
                out.push(format!("\"{}\":{}", escape_json(k), to_json_val(&item, ctx, depth + 1)?));
            }
            Ok(format!("{{{}}}", out.join(",")))
        }
        Val::Closure { .. } | Val::Builtin(_) => Err("error: cannot convert function to JSON".into()),
    }
}

fn exec_builtin(name: &str, args: &[Val], ctx: &mut EvalCtx) -> Result<Val, String> {
    ctx.tick(|| format!("builtin.{name}"))?;
    match name {
        "throw" => Err(format!("error: {}", expect_str(&args[0], "throw")?)),
        "abort" => Err(format!("evaluation aborted: {}", expect_str(&args[0], "abort")?)),
        "import" => Err("error: import from host filesystem is sandboxed in browser WASM (use inline Nix modules or let bindings)".into()),
        "trace" => {
            let msg = match &args[0] {
                Val::Str(s) => s.clone(),
                other => pretty_val(other, ctx, 0)?,
            };
            ctx.trace_log.push(msg);
            Ok(args[1].clone())
        }
        "seq" => Ok(args[1].clone()),
        "deepSeq" => {
            let _ = pretty_val(&args[0], ctx, 0)?;
            Ok(args[1].clone())
        }
        "isNull" => Ok(Val::Bool(matches!(args[0], Val::Null))),
        "isInt" => Ok(Val::Bool(matches!(args[0], Val::Int(_)))),
        "isFloat" => Ok(Val::Bool(matches!(args[0], Val::Float(_)))),
        "isBool" => Ok(Val::Bool(matches!(args[0], Val::Bool(_)))),
        "isString" => Ok(Val::Bool(matches!(args[0], Val::Str(_)))),
        "isList" => Ok(Val::Bool(matches!(args[0], Val::List(_)))),
        "isAttrs" => Ok(Val::Bool(matches!(args[0], Val::Attrs(_)))),
        "isFunction" => Ok(Val::Bool(matches!(args[0], Val::Closure { .. } | Val::Builtin(_)))),
        "typeOf" => Ok(Val::Str(args[0].type_name().into())),
        "toString" => Ok(Val::Str(val_to_string(&args[0], ctx)?)),
        "toJSON" => Ok(Val::Str(to_json_val(&args[0], ctx, 0)?)),
        "stringLength" => Ok(Val::Int(expect_str(&args[0], "stringLength")?.chars().count() as i64)),
        "substring" => {
            let start = expect_int(&args[0], "substring")?.max(0) as usize;
            let len = expect_int(&args[1], "substring")?.max(0) as usize;
            let s = expect_str(&args[2], "substring")?;
            let sub: String = s.chars().skip(start).take(len).collect();
            Ok(Val::Str(sub))
        }
        "replaceStrings" => {
            let from_list = expect_list_strs(&args[0], ctx, "replaceStrings")?;
            let to_list = expect_list_strs(&args[1], ctx, "replaceStrings")?;
            let mut s = expect_str(&args[2], "replaceStrings")?.to_string();
            for (f, t) in from_list.iter().zip(to_list.iter()) {
                if !f.is_empty() {
                    s = s.replace(f.as_str(), t.as_str());
                }
            }
            Ok(Val::Str(s))
        }
        "splitVersion" => {
            let s = expect_str(&args[0], "splitVersion")?;
            let parts = s
                .split('.')
                .map(|p| eager_thunk(Val::Str(p.to_string())))
                .collect();
            Ok(Val::List(parts))
        }
        "length" => match &args[0] {
            Val::List(xs) => Ok(Val::Int(xs.len() as i64)),
            other => Err(format!("error: length expects list, got {}", other.type_name())),
        },
        "head" => match &args[0] {
            Val::List(xs) if !xs.is_empty() => force(&xs[0], ctx),
            Val::List(_) => Err("error: 'head' called on an empty list".into()),
            other => Err(format!("error: head expects list, got {}", other.type_name())),
        },
        "tail" => match &args[0] {
            Val::List(xs) if !xs.is_empty() => Ok(Val::List(xs[1..].to_vec())),
            Val::List(_) => Err("error: 'tail' called on an empty list".into()),
            other => Err(format!("error: tail expects list, got {}", other.type_name())),
        },
        "elemAt" => {
            let idx = expect_int(&args[1], "elemAt")?;
            match &args[0] {
                Val::List(xs) if idx >= 0 && (idx as usize) < xs.len() => force(&xs[idx as usize], ctx),
                Val::List(_) => Err(format!("error: list index {idx} out of bounds")),
                other => Err(format!("error: elemAt expects list, got {}", other.type_name())),
            }
        }
        "elem" => match &args[1] {
            Val::List(xs) => {
                for th in xs {
                    let v = force(th, ctx)?;
                    if vals_eq(&args[0], &v, ctx)? {
                        return Ok(Val::Bool(true));
                    }
                }
                Ok(Val::Bool(false))
            }
            other => Err(format!("error: elem expects list, got {}", other.type_name())),
        },
        "map" => match &args[1] {
            Val::List(xs) => {
                let mut out = Vec::with_capacity(xs.len());
                for th in xs {
                    out.push(eager_thunk(apply_thunk(args[0].clone(), th.clone(), ctx)?));
                }
                Ok(Val::List(out))
            }
            other => Err(format!("error: map expects list, got {}", other.type_name())),
        },
        "filter" => match &args[1] {
            Val::List(xs) => {
                let mut out = Vec::new();
                for th in xs {
                    match apply_thunk(args[0].clone(), th.clone(), ctx)? {
                        Val::Bool(true) => out.push(th.clone()),
                        Val::Bool(false) => {}
                        other => return Err(format!("error: filter predicate returned {}", other.type_name())),
                    }
                }
                Ok(Val::List(out))
            }
            other => Err(format!("error: filter expects list, got {}", other.type_name())),
        },
        "foldl'" => match &args[2] {
            Val::List(xs) => {
                let mut acc = args[1].clone();
                for th in xs {
                    let next_fn = apply_thunk(args[0].clone(), eager_thunk(acc), ctx)?;
                    acc = apply_thunk(next_fn, th.clone(), ctx)?;
                }
                Ok(acc)
            }
            other => Err(format!("error: foldl' expects list, got {}", other.type_name())),
        },
        "genList" => {
            let n = expect_int(&args[1], "genList")?;
            if n < 0 {
                return Err("error: genList count cannot be negative".into());
            }
            let mut out = Vec::with_capacity(n as usize);
            for idx in 0..n {
                out.push(eager_thunk(apply_thunk(args[0].clone(), eager_thunk(Val::Int(idx)), ctx)?));
            }
            Ok(Val::List(out))
        }
        "concatLists" => match &args[0] {
            Val::List(xs) => {
                let mut out = Vec::new();
                for th in xs {
                    match force(th, ctx)? {
                        Val::List(inner) => out.extend(inner),
                        other => return Err(format!("error: concatLists expected list element, got {}", other.type_name())),
                    }
                }
                Ok(Val::List(out))
            }
            other => Err(format!("error: concatLists expected list, got {}", other.type_name())),
        },
        "concatStringsSep" => {
            let sep = expect_str(&args[0], "concatStringsSep")?;
            let items = expect_list_strs(&args[1], ctx, "concatStringsSep")?;
            Ok(Val::Str(items.join(sep)))
        }
        "any" => match &args[1] {
            Val::List(xs) => {
                for th in xs {
                    if let Val::Bool(true) = apply_thunk(args[0].clone(), th.clone(), ctx)? {
                        return Ok(Val::Bool(true));
                    }
                }
                Ok(Val::Bool(false))
            }
            other => Err(format!("error: any expects list, got {}", other.type_name())),
        },
        "all" => match &args[1] {
            Val::List(xs) => {
                for th in xs {
                    if let Val::Bool(false) = apply_thunk(args[0].clone(), th.clone(), ctx)? {
                        return Ok(Val::Bool(false));
                    }
                }
                Ok(Val::Bool(true))
            }
            other => Err(format!("error: all expects list, got {}", other.type_name())),
        },
        "sort" => match &args[1] {
            Val::List(xs) => {
                let mut vals = Vec::with_capacity(xs.len());
                for th in xs {
                    vals.push(force(th, ctx)?);
                }
                for i in 1..vals.len() {
                    let mut j = i;
                    while j > 0 {
                        let f1 = apply_thunk(args[0].clone(), eager_thunk(vals[j].clone()), ctx)?;
                        let less = apply_thunk(f1, eager_thunk(vals[j - 1].clone()), ctx)?;
                        if matches!(less, Val::Bool(true)) {
                            vals.swap(j, j - 1);
                            j -= 1;
                        } else {
                            break;
                        }
                    }
                }
                Ok(Val::List(vals.into_iter().map(eager_thunk).collect()))
            }
            other => Err(format!("error: sort expects list, got {}", other.type_name())),
        },
        "attrNames" => match &args[0] {
            Val::Attrs(m) => Ok(Val::List(m.keys().map(|k| eager_thunk(Val::Str(k.clone()))).collect())),
            other => Err(format!("error: attrNames expects set, got {}", other.type_name())),
        },
        "attrValues" => match &args[0] {
            Val::Attrs(m) => Ok(Val::List(m.values().cloned().collect())),
            other => Err(format!("error: attrValues expects set, got {}", other.type_name())),
        },
        "hasAttr" => {
            let k = expect_str(&args[0], "hasAttr")?;
            match &args[1] {
                Val::Attrs(m) => Ok(Val::Bool(m.contains_key(k))),
                other => Err(format!("error: hasAttr expects set, got {}", other.type_name())),
            }
        }
        "getAttr" => {
            let k = expect_str(&args[0], "getAttr")?;
            match &args[1] {
                Val::Attrs(m) => match m.get(k) {
                    Some(th) => force(th, ctx),
                    None => Err(format!("error: attribute '{k}' missing")),
                },
                other => Err(format!("error: getAttr expects set, got {}", other.type_name())),
            }
        }
        "listToAttrs" => match &args[0] {
            Val::List(xs) => {
                let mut map = BTreeMap::new();
                for th in xs {
                    match force(th, ctx)? {
                        Val::Attrs(pair) => {
                            let n_th = pair.get("name").ok_or("error: listToAttrs entry missing 'name'")?;
                            let v_th = pair.get("value").ok_or("error: listToAttrs entry missing 'value'")?;
                            let k = match force(n_th, ctx)? {
                                Val::Str(s) => s,
                                other => return Err(format!("error: listToAttrs name must be string, got {}", other.type_name())),
                            };
                            map.entry(k).or_insert_with(|| v_th.clone());
                        }
                        other => return Err(format!("error: listToAttrs expected set element, got {}", other.type_name())),
                    }
                }
                Ok(Val::Attrs(map))
            }
            other => Err(format!("error: listToAttrs expected list, got {}", other.type_name())),
        },
        "mapAttrs" => match &args[1] {
            Val::Attrs(m) => {
                let mut out = BTreeMap::new();
                for (k, th) in m {
                    let f1 = apply_thunk(args[0].clone(), eager_thunk(Val::Str(k.clone())), ctx)?;
                    let nv = apply_thunk(f1, th.clone(), ctx)?;
                    out.insert(k.clone(), eager_thunk(nv));
                }
                Ok(Val::Attrs(out))
            }
            other => Err(format!("error: mapAttrs expected set, got {}", other.type_name())),
        },
        "removeAttrs" => {
            let drop_names = expect_list_strs(&args[1], ctx, "removeAttrs")?;
            match &args[0] {
                Val::Attrs(m) => {
                    let mut out = m.clone();
                    for k in drop_names {
                        out.remove(&k);
                    }
                    Ok(Val::Attrs(out))
                }
                other => Err(format!("error: removeAttrs expected set, got {}", other.type_name())),
            }
        }
        "intersectAttrs" => match (&args[0], &args[1]) {
            (Val::Attrs(a), Val::Attrs(b)) => {
                let mut out = BTreeMap::new();
                for (k, v) in b {
                    if a.contains_key(k) {
                        out.insert(k.clone(), v.clone());
                    }
                }
                Ok(Val::Attrs(out))
            }
            (a, b) => Err(format!("error: intersectAttrs expected sets, got {} and {}", a.type_name(), b.type_name())),
        },
        "catAttrs" => {
            let attr = expect_str(&args[0], "catAttrs")?;
            match &args[1] {
                Val::List(xs) => {
                    let mut out = Vec::new();
                    for th in xs {
                        if let Val::Attrs(m) = force(th, ctx)? {
                            if let Some(v) = m.get(attr) {
                                out.push(v.clone());
                            }
                        }
                    }
                    Ok(Val::List(out))
                }
                other => Err(format!("error: catAttrs expected list, got {}", other.type_name())),
            }
        }
        "hashString" => {
            let algo = expect_str(&args[0], "hashString")?;
            let msg = expect_str(&args[1], "hashString")?;
            if algo == "sha256" {
                Ok(Val::Str(sha256_hex(msg.as_bytes())))
            } else {
                Err(format!("error: browser nix-eval WASM supports 'sha256' in hashString (got '{algo}')"))
            }
        }
        "derivation" => {
            let m = match &args[0] {
                Val::Attrs(m) => m,
                other => return Err(format!("error: derivation expects set, got {}", other.type_name())),
            };
            let drv_name = match m.get("name") {
                Some(th) => val_to_string(&force(th, ctx)?, ctx)?,
                None => return Err("error: derivation requires 'name' attribute".into()),
            };
            let system = match m.get("system") {
                Some(th) => val_to_string(&force(th, ctx)?, ctx)?,
                None => "x86_64-linux".into(),
            };
            let json_desc = to_json_val(&Val::Attrs(m.clone()), ctx, 0).unwrap_or_else(|_| drv_name.clone());
            let hash_out = nix_base32_32chars(&sha256(format!("output:out:{json_desc}").as_bytes()));
            let hash_drv = nix_base32_32chars(&sha256(format!("drv:{json_desc}").as_bytes()));
            let out_path = format!("/nix/store/{hash_out}-{drv_name}");
            let drv_path = format!("/nix/store/{hash_drv}-{drv_name}.drv");

            let mut res = m.clone();
            res.insert("type".into(), eager_thunk(Val::Str("derivation".into())));
            res.insert("name".into(), eager_thunk(Val::Str(drv_name)));
            res.insert("system".into(), eager_thunk(Val::Str(system)));
            res.insert("outPath".into(), eager_thunk(Val::Str(out_path)));
            res.insert("drvPath".into(), eager_thunk(Val::Str(drv_path)));
            Ok(Val::Attrs(res))
        }
        "lib_mkOverride" => {
            let prio = expect_int(&args[0], "lib.mkOverride")?;
            let mut out = BTreeMap::new();
            out.insert("_type".into(), eager_thunk(Val::Str("override".into())));
            out.insert("priority".into(), eager_thunk(Val::Int(prio)));
            out.insert("content".into(), eager_thunk(args[1].clone()));
            Ok(Val::Attrs(out))
        }
        "lib_optional" => match args[0] {
            Val::Bool(true) => Ok(Val::List(vec![eager_thunk(args[1].clone())])),
            Val::Bool(false) => Ok(Val::List(Vec::new())),
            ref other => Err(format!("error: lib.optional expects bool, got {}", other.type_name())),
        },
        "lib_optionals" => match args[0] {
            Val::Bool(true) => match &args[1] {
                Val::List(xs) => Ok(Val::List(xs.clone())),
                other => Err(format!("error: lib.optionals expects list, got {}", other.type_name())),
            },
            Val::Bool(false) => Ok(Val::List(Vec::new())),
            ref other => Err(format!("error: lib.optionals expects bool, got {}", other.type_name())),
        },
        "lib_optionalAttrs" => match args[0] {
            Val::Bool(true) => match &args[1] {
                Val::Attrs(m) => Ok(Val::Attrs(m.clone())),
                other => Err(format!("error: lib.optionalAttrs expects set, got {}", other.type_name())),
            },
            Val::Bool(false) => Ok(Val::Attrs(BTreeMap::new())),
            ref other => Err(format!("error: lib.optionalAttrs expects bool, got {}", other.type_name())),
        },
        "lib_recursiveUpdate" => recursive_update(&args[0], &args[1], ctx),
        "lib_pipe" => match &args[1] {
            Val::List(fns) => {
                let mut cur = args[0].clone();
                for f_th in fns {
                    let f = force(f_th, ctx)?;
                    cur = apply_thunk(f, eager_thunk(cur), ctx)?;
                }
                Ok(cur)
            }
            other => Err(format!("error: lib.pipe expects list of functions, got {}", other.type_name())),
        },
        "lib_id" => Ok(args[0].clone()),
        "lib_const" => Ok(args[0].clone()),
        other => Err(format!("error: unknown builtin '{other}'")),
    }
}

fn recursive_update(a: &Val, b: &Val, ctx: &mut EvalCtx) -> Result<Val, String> {
    match (a, b) {
        (Val::Attrs(ma), Val::Attrs(mb)) => {
            let mut out = ma.clone();
            for (k, v_b) in mb {
                if let Some(v_a) = out.get(k) {
                    let va = force(v_a, ctx)?;
                    let vb = force(v_b, ctx)?;
                    if matches!((&va, &vb), (Val::Attrs(_), Val::Attrs(_))) {
                        let merged = recursive_update(&va, &vb, ctx)?;
                        out.insert(k.clone(), eager_thunk(merged));
                        continue;
                    }
                }
                out.insert(k.clone(), v_b.clone());
            }
            Ok(Val::Attrs(out))
        }
        _ => Ok(b.clone()),
    }
}

fn expect_str<'a>(v: &'a Val, ctx_name: &str) -> Result<&'a str, String> {
    match v {
        Val::Str(s) => Ok(s.as_str()),
        other => Err(format!("error: {ctx_name} expects string, got {}", other.type_name())),
    }
}

fn expect_int(v: &Val, ctx_name: &str) -> Result<i64, String> {
    match v {
        Val::Int(i) => Ok(*i),
        other => Err(format!("error: {ctx_name} expects int, got {}", other.type_name())),
    }
}

fn expect_list_strs(v: &Val, ctx: &mut EvalCtx, ctx_name: &str) -> Result<Vec<String>, String> {
    match v {
        Val::List(xs) => {
            let mut out = Vec::with_capacity(xs.len());
            for th in xs {
                let item = force(th, ctx)?;
                out.push(val_to_string(&item, ctx)?);
            }
            Ok(out)
        }
        other => Err(format!("error: {ctx_name} expects list, got {}", other.type_name())),
    }
}

fn build_std_env() -> EnvRef {
    let b = |name: &'static str, arity: usize| eager_thunk(Val::Builtin(BuiltinFn::Id(name, arity, Vec::new())));

    let mut builtins_map = BTreeMap::new();
    for &(name, arity) in &[
        ("map", 2),
        ("filter", 2),
        ("foldl'", 3),
        ("genList", 2),
        ("concatLists", 1),
        ("concatStringsSep", 2),
        ("length", 1),
        ("head", 1),
        ("tail", 1),
        ("elem", 2),
        ("elemAt", 2),
        ("any", 2),
        ("all", 2),
        ("sort", 2),
        ("attrNames", 1),
        ("attrValues", 1),
        ("hasAttr", 2),
        ("getAttr", 2),
        ("listToAttrs", 1),
        ("mapAttrs", 2),
        ("removeAttrs", 2),
        ("intersectAttrs", 2),
        ("catAttrs", 2),
        ("isInt", 1),
        ("isFloat", 1),
        ("isBool", 1),
        ("isNull", 1),
        ("isString", 1),
        ("isList", 1),
        ("isAttrs", 1),
        ("isFunction", 1),
        ("typeOf", 1),
        ("toString", 1),
        ("toJSON", 1),
        ("stringLength", 1),
        ("substring", 3),
        ("replaceStrings", 3),
        ("splitVersion", 1),
        ("hashString", 2),
        ("trace", 2),
        ("throw", 1),
        ("abort", 1),
        ("seq", 2),
        ("deepSeq", 2),
        ("derivation", 1),
        ("import", 1),
    ] {
        builtins_map.insert(name.to_string(), b(name, arity));
    }
    builtins_map.insert("nixVersion".into(), eager_thunk(Val::Str("2.24.0-wasm".into())));
    builtins_map.insert("currentSystem".into(), eager_thunk(Val::Str("x86_64-linux".into())));
    builtins_map.insert("true".into(), eager_thunk(Val::Bool(true)));
    builtins_map.insert("false".into(), eager_thunk(Val::Bool(false)));
    builtins_map.insert("null".into(), eager_thunk(Val::Null));

    let mut lib_map = BTreeMap::new();
    lib_map.insert("mkOverride".into(), b("lib_mkOverride", 2));
    lib_map.insert("mkDefault".into(), eager_thunk(Val::Builtin(BuiltinFn::Id("lib_mkOverride", 2, vec![Val::Int(1000)]))));
    lib_map.insert("mkForce".into(), eager_thunk(Val::Builtin(BuiltinFn::Id("lib_mkOverride", 2, vec![Val::Int(50)]))));
    lib_map.insert("optional".into(), b("lib_optional", 2));
    lib_map.insert("optionals".into(), b("lib_optionals", 2));
    lib_map.insert("optionalAttrs".into(), b("lib_optionalAttrs", 2));
    lib_map.insert("recursiveUpdate".into(), b("lib_recursiveUpdate", 2));
    lib_map.insert("pipe".into(), b("lib_pipe", 2));
    lib_map.insert("id".into(), b("lib_id", 1));
    lib_map.insert("const".into(), b("lib_const", 2));
    lib_map.insert(
        "fakeHash".into(),
        eager_thunk(Val::Str("sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=".into())),
    );
    lib_map.insert(
        "fakeSha256".into(),
        eager_thunk(Val::Str("0000000000000000000000000000000000000000000000000000000000000000".into())),
    );

    let mut vars = BTreeMap::new();
    vars.insert("true".into(), eager_thunk(Val::Bool(true)));
    vars.insert("false".into(), eager_thunk(Val::Bool(false)));
    vars.insert("null".into(), eager_thunk(Val::Null));
    vars.insert("builtins".into(), eager_thunk(Val::Attrs(builtins_map)));
    vars.insert("lib".into(), eager_thunk(Val::Attrs(lib_map)));
    vars.insert("map".into(), b("map", 2));
    vars.insert("toString".into(), b("toString", 1));
    vars.insert("throw".into(), b("throw", 1));
    vars.insert("abort".into(), b("abort", 1));
    vars.insert("isNull".into(), b("isNull", 1));
    vars.insert("derivation".into(), b("derivation", 1));
    vars.insert("import".into(), b("import", 1));

    Rc::new(EnvFrame {
        vars,
        with_scopes: Vec::new(),
        parent: None,
    })
}

fn escape_nix_str(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            _ => out.push(c),
        }
    }
    out
}

fn escape_json(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        match c {
            '\\' => out.push_str("\\\\"),
            '"' => out.push_str("\\\""),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out
}

fn json_str_array(items: &[String]) -> String {
    let body: Vec<String> = items.iter().map(|s| format!("\"{}\"", escape_json(s))).collect();
    format!("[{}]", body.join(","))
}

fn evaluate_source_to_json(src: &str) -> String {
    let trimmed = src.trim();
    if trimmed.is_empty() {
        return "{\"ok\":false,\"error\":\"error: empty Nix expression\",\"ast\":\"\",\"steps\":[],\"traces\":[],\"stepCount\":0,\"engine\":\"rust-nix-eval-wasm\"}".into();
    }

    let toks = match tokenize(trimmed) {
        Ok(t) => t,
        Err(err) => {
            return format!(
                "{{\"ok\":false,\"error\":\"{}\",\"ast\":\"\",\"steps\":[],\"traces\":[],\"stepCount\":0,\"engine\":\"rust-nix-eval-wasm\"}}",
                escape_json(&err)
            );
        }
    };

    let mut parser = Parser { toks, pos: 0 };
    let ast = match parser.parse_program() {
        Ok(a) => a,
        Err(err) => {
            return format!(
                "{{\"ok\":false,\"error\":\"{}\",\"ast\":\"\",\"steps\":[],\"traces\":[],\"stepCount\":0,\"engine\":\"rust-nix-eval-wasm\"}}",
                escape_json(&err)
            );
        }
    };

    let ast_str = format_ast(&ast, 0);
    let env = build_std_env();
    let mut ctx = EvalCtx::new();

    match eval(&ast, &env, &mut ctx).and_then(|v| {
        let vt = v.type_name();
        let pretty = pretty_val(&v, &mut ctx, 0)?;
        Ok((pretty, vt))
    }) {
        Ok((val_str, vt)) => format!(
            "{{\"ok\":true,\"value\":\"{}\",\"valueType\":\"{}\",\"ast\":\"{}\",\"steps\":{},\"traces\":{},\"stepCount\":{},\"engine\":\"rust-nix-eval-wasm\"}}",
            escape_json(&val_str),
            vt,
            escape_json(&ast_str),
            json_str_array(&ctx.eval_steps),
            json_str_array(&ctx.trace_log),
            ctx.steps
        ),
        Err(err) => format!(
            "{{\"ok\":false,\"error\":\"{}\",\"ast\":\"{}\",\"steps\":{},\"traces\":{},\"stepCount\":{},\"engine\":\"rust-nix-eval-wasm\"}}",
            escape_json(&err),
            escape_json(&ast_str),
            json_str_array(&ctx.eval_steps),
            json_str_array(&ctx.trace_log),
            ctx.steps
        ),
    }
}
