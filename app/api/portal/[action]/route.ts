import { env } from "cloudflare:workers";
import { emailPattern, subjects } from "../../../../lib/portal-rules";
import { nonNegativeInteger, registrationPasswordHelp, validRegistrationPassword, validUsername, type AccountProfile } from "../../../../lib/account-rules";

export const dynamic = "force-dynamic";

const COOKIE = "valle_practica";
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const encoder = new TextEncoder();

type Fields = Record<string, unknown>;

function send(data: object, status = 200, cookie?: string) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  if (cookie) headers.set("Set-Cookie", cookie);
  return Response.json(data, { status, headers });
}

function fail(error: string, status = 400) {
  return send({ error }, status);
}

function text(fields: Fields, name: string) {
  return typeof fields[name] === "string" ? fields[name] : "";
}

function hex(bytes: Uint8Array) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function sha256(token: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(token))));
}

async function derive(password: string, salt: string) {
  const key = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: encoder.encode(salt), iterations: 100000 }, key, 256,
  );
  return hex(new Uint8Array(bits));
}

function sameHash(first: string, second: string) {
  if (first.length !== second.length) return false;
  let difference = 0;
  for (let i = 0; i < first.length; i++) difference |= first.charCodeAt(i) ^ second.charCodeAt(i);
  return difference === 0;
}

function sessionToken(request: Request) {
  const token = request.headers.get("cookie")?.match(/(?:^|;\s*)valle_practica=([a-f0-9]{64})(?:;|$)/)?.[1];
  return token || "";
}

function sessionCookie(request: Request, token: string, maxAge: number) {
  const url = new URL(request.url);
  const localHttp = url.protocol === "http:" && ["127.0.0.1", "localhost"].includes(url.hostname);
  return `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${localHttp ? "" : "; Secure"}`;
}

async function currentProfile(request: Request, db: D1Database) {
  const token = sessionToken(request);
  if (!token) return null;
  return db.prepare(
    "SELECT a.name, a.surname, a.username, a.email FROM accounts a JOIN sessions s ON a.id = s.account_id WHERE s.token_hash = ? AND s.expires_at > ?",
  ).bind(await sha256(token), Date.now()).first<AccountProfile>();
}

export async function GET(request: Request, context: { params: Promise<{ action: string }> }) {
  if ((await context.params).action !== "sesion") return fail("Operación desconocida.", 404);
  try {
    if (!env.DB) return fail("Portal temporalmente no disponible.", 503);
    return send({ user: await currentProfile(request, env.DB) });
  } catch {
    return fail("No pudimos consultar la sesión. Intenta nuevamente.", 503);
  }
}

async function register(db: D1Database, fields: Fields) {
  const name = text(fields, "name").trim();
  const surname = text(fields, "surname").trim();
  const username = text(fields, "username").trim().toLowerCase();
  const email = text(fields, "email").trim().toLowerCase();
  const password = text(fields, "password");
  const country = text(fields, "country").trim();
  const identificationNumber = text(fields, "identificationNumber").trim();
  const age = nonNegativeInteger(text(fields, "age"));
  const dependents = nonNegativeInteger(text(fields, "dependents"));
  const phone = text(fields, "phone").trim();
  if (name.length < 2 || name.length > 80) return fail("El nombre debe tener entre 2 y 80 caracteres.");
  if (!surname || surname.length > 80) return fail("Ingresa un apellido válido.");
  if (!validUsername(username)) return fail("El usuario admite hasta 40 letras, números, puntos, guiones o guiones bajos.");
  if (email.length > 254 || !emailPattern.test(email)) return fail("Ingresa un correo válido.");
  if (!validRegistrationPassword(password)) return fail(registrationPasswordHelp);
  if (!country || country.length > 80) return fail("Ingresa un país válido.");
  if (!identificationNumber || identificationNumber.length > 40) return fail("Ingresa un número de identificación de prueba.");
  if (age === null) return fail("Ingresa una edad en años completos.");
  if (dependents === null) return fail("Ingresa una cantidad entera de cargas familiares, a partir de 0.");
  if (phone.length > 32 || !/^[+\d\s().-]+$/.test(phone) || !/\d/.test(phone)) return fail("Ingresa un teléfono válido.");

  const salt = hex(crypto.getRandomValues(new Uint8Array(16)));
  const result = await db.prepare(
    "INSERT INTO accounts (id, name, surname, username, email, country, identification_number, age, dependents, phone, salt, password_hash) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
  ).bind(
    crypto.randomUUID(), name, surname, username, email, country, identificationNumber,
    age, dependents, phone, salt, await derive(password, salt),
  ).run();
  if (!result.meta.changes) {
    const duplicateEmail = await db.prepare("SELECT 1 FROM accounts WHERE email = ?").bind(email).first();
    return fail(duplicateEmail ? "Ese correo ya está registrado." : "Ese usuario ya está registrado.", 409);
  }
  return send({ username }, 201);
}

async function login(request: Request, db: D1Database, fields: Fields) {
  const identifier = (text(fields, "identifier") || text(fields, "email")).trim().toLowerCase();
  const password = text(fields, "password");
  const byEmail = identifier.includes("@");
  const invalidCredentials = byEmail ? "Correo o contraseña incorrectos." : "Usuario o contraseña incorrectos.";
  const validIdentifier = byEmail ? identifier.length <= 254 && emailPattern.test(identifier) : validUsername(identifier);
  if (!validIdentifier || !password || password.length > 128) {
    return fail(invalidCredentials, 401);
  }
  const account = await db.prepare(
    byEmail
      ? "SELECT id, name, surname, username, email, salt, password_hash FROM accounts WHERE email = ?"
      : "SELECT id, name, surname, username, email, salt, password_hash FROM accounts WHERE username = ?",
  ).bind(identifier).first<AccountProfile & { id: string; salt: string; password_hash: string }>();
  const attempted = await derive(password, account?.salt ?? "8749a66658754ad9a2f74ef09976106e");
  if (!account || !sameHash(attempted, account.password_hash)) return fail(invalidCredentials, 401);

  const token = hex(crypto.getRandomValues(new Uint8Array(32)));
  const existing = sessionToken(request);
  const commands = [
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(Date.now()),
    db.prepare("INSERT INTO sessions (token_hash, account_id, expires_at) VALUES (?, ?, ?)")
      .bind(await sha256(token), account.id, Date.now() + SESSION_SECONDS * 1000),
  ];
  if (existing) commands.unshift(db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(existing)));
  await db.batch(commands);
  const { name, surname, username, email } = account;
  return send({ user: { name, surname, username, email } }, 200, sessionCookie(request, token, SESSION_SECONDS));
}

async function contact(db: D1Database, fields: Fields) {
  const name = text(fields, "name").trim();
  const email = text(fields, "email").trim().toLowerCase();
  const subject = text(fields, "subject");
  const message = text(fields, "message").trim();
  if (name.length < 2 || name.length > 80) return fail("El nombre debe tener entre 2 y 80 caracteres.");
  if (email.length > 254 || !emailPattern.test(email)) return fail("Ingresa un correo válido.");
  if (!subjects.includes(subject)) return fail("Selecciona un motivo de contacto.");
  if (message.length < 10 || message.length > 500) return fail("El mensaje debe tener entre 10 y 500 caracteres.");
  if (fields.consent !== true) return fail("Confirma que tu mensaje usa datos ficticios.");

  const ticket = `VS-${crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase()}`;
  await db.prepare("INSERT INTO contacts (ticket, name, email, subject, message, created_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(ticket, name, email, subject, message, Date.now()).run();
  return send({ ticket }, 201);
}

export async function POST(request: Request, context: { params: Promise<{ action: string }> }) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return fail("Solicitud no permitida.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail("Formato inválido.", 415);
  let fields: Fields;
  try {
    const raw = await request.text();
    if (raw.length > 6000) return fail("La solicitud supera el tamaño permitido.", 413);
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value)) return fail("Datos inválidos.");
    fields = value;
  } catch {
    return fail("Datos inválidos.");
  }
  const { action } = await context.params;
  const db = env.DB;
  if (!db) return fail("Portal temporalmente no disponible.", 503);
  try {
    if (action === "registro") return await register(db, fields);
    if (action === "login") return await login(request, db, fields);
    if (action === "contacto") return await contact(db, fields);
    if (action === "salir") {
      const token = sessionToken(request);
      if (token) await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
      return send({ user: null }, 200, sessionCookie(request, "", 0));
    }
    return fail("Operación desconocida.", 404);
  } catch {
    return fail("No pudimos completar la solicitud. Intenta nuevamente.", 503);
  }
}
