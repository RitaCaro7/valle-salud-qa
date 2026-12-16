"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft, ArrowRight, Calculator, Check,
  ChevronDown, HeartPulse, Images, Mail, Plus, ShieldCheck, UserRound, X,
} from "lucide-react";
import { emailPattern, plans, quote, subjects, type PlanId } from "../lib/portal-rules";
import { registrationPasswordHelp, registrationPasswordPattern, usernamePattern, type AccountProfile } from "../lib/account-rules";

const promotions = [
  { label: "Promoción familiar", title: "Tu salud, más cerca.", text: "Cuida a quienes más quieres. Con el plan Familiar y al menos una carga, obtén un 10 % de descuento el primer mes.", image: "/media/consulta.webp", alt: "Médica conversando con una paciente", plan: "familiar" },
  { label: "Plan Esencial", title: "Parte por lo esencial.", text: "Explora un plan personal con atención ambulatoria y una tarifa base de $17.990 al mes.", image: "/media/familia.webp", alt: "Familia caminando en un parque", plan: "esencial" },
  { label: "Plan Plus", title: "Atención donde estés.", text: "Descubre el plan Plus y sus beneficios de orientación en línea para tu día a día.", image: "/media/telemedicina.webp", alt: "Paciente en una consulta en línea", plan: "plus" },
] as const;

const photos = [
  { id: "consulta", label: "Consulta médica", category: "Atención presencial", alt: "Médica atendiendo a una paciente en consulta" },
  { id: "familia", label: "Bienestar en familia", category: "Bienestar", alt: "Padres y su hija paseando en un parque" },
  { id: "centro", label: "Atención cercana", category: "Atención presencial", alt: "Paciente mayor conversando con una profesional de salud" },
  { id: "telemedicina", label: "Consulta en línea", category: "Telemedicina", alt: "Paciente usando su computador para una videoconsulta" },
];
type Photo = typeof photos[number];
type FormFields = Record<string, string | boolean>;
type Mode = "login" | "registro";
const currency = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP" });

async function api<T>(action: string, fields?: FormFields): Promise<T> {
  const response = await fetch(`/api/portal/${action}`, fields ? {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(fields),
  } : { cache: "no-store" });
  if (!response.ok) {
    const data = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(data?.error || "No pudimos completar la solicitud.");
  }
  return await response.json() as T;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "No pudimos completar la solicitud.";
}

function Brand() {
  return <a className="brand" href="#inicio"><span className="brand-icon"><HeartPulse size={22} aria-hidden="true" /></span><span>Valle<span className="brand-accent">Salud</span></span></a>;
}

export default function Page() {
  const [slide, setSlide] = useState(0);
  const [plan, setPlan] = useState<PlanId | "">("");
  const [result, setResult] = useState<ReturnType<typeof quote>>(null);
  const [quotedPlan, setQuotedPlan] = useState<PlanId>("esencial");
  const [quoteError, setQuoteError] = useState("");
  const [category, setCategory] = useState("Todas");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [profile, setProfile] = useState<AccountProfile | null>(null);
  const [mode, setMode] = useState<Mode>("login");
  const [accountMessage, setAccountMessage] = useState("");
  const [accountError, setAccountError] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [registeredUsername, setRegisteredUsername] = useState("");
  const [contactBusy, setContactBusy] = useState(false);
  const [contactError, setContactError] = useState("");
  const [ticket, setTicket] = useState("");
  const [messageLength, setMessageLength] = useState(0);
  const authModal = useRef<HTMLDialogElement>(null);
  const galleryModal = useRef<HTMLDialogElement>(null);
  const hero = promotions[slide];

  useEffect(() => {
    let active = true;
    api<{ user: AccountProfile | null }>("sesion").then((data) => { if (active) setProfile(data.user); }).catch(() => {});
    return () => { active = false; };
  }, []);

  function changeSlide(step: number) {
    setSlide((current) => step === -1 && current === 2 ? 0 : (current + step + promotions.length) % promotions.length);
  }

  function updateQuote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const age = String(fields.get("age") || "").trim();
    const dependents = String(fields.get("dependents") || "").trim();
    if (!age || !dependents || !plan) {
      setResult(null);
      setQuoteError("Completa la edad, el plan y la cantidad de cargas.");
      return;
    }
    const next = quote(Number(age), Number(dependents), plan);
    setResult(next);
    setQuotedPlan(plan);
    setQuoteError(next ? "" : "Ingresa una edad entera entre 18 y 70 años y de 0 a 4 cargas.");
  }

  function openAccount(nextMode: Mode) {
    setMode(nextMode);
    setAccountError("");
    setAccountMessage("");
    setRegisteredUsername("");
    if (!authModal.current?.open) authModal.current?.showModal();
  }

  async function submitAccount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (authBusy) return;
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form)) as FormFields;
    setAuthBusy(true);
    setAccountError("");
    setAccountMessage("");
    try {
      if (mode === "registro") {
        const { username } = await api<{ username: string }>("registro", values);
        form.reset();
        setRegisteredUsername(username);
        setMode("login");
        setAccountMessage("Cuenta creada. Inicia sesión con tu usuario o correo y tu clave de prueba.");
      } else {
        const { user } = await api<{ user: AccountProfile }>("login", values);
        setProfile(user);
        setAccountMessage("Sesión iniciada.");
      }
    } catch (error) {
      setAccountError(errorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  }

  async function logout() {
    if (authBusy) return;
    setAuthBusy(true);
    setAccountError("");
    setAccountMessage("");
    try {
      await api("salir", {});
      setProfile(null);
      setMode("login");
      setRegisteredUsername("");
      setAccountMessage("Cerraste la sesión del portal.");
    } catch (error) {
      setAccountError(errorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  }

  async function submitContact(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (contactBusy) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const values = Object.fromEntries(fields) as FormFields;
    values.consent = fields.has("consent");
    setContactError("");
    setTicket("");
    if (!emailPattern.test(String(values.email).trim())) {
      setContactError("Ingresa un correo válido para tu solicitud.");
      return;
    }
    setContactBusy(true);
    try {
      const data = await api<{ ticket: string }>("contacto", values);
      form.reset();
      setTicket(data.ticket);
    } catch (error) {
      setContactError(errorMessage(error));
    } finally {
      setContactBusy(false);
    }
  }

  return (
    <>
      <a className="skip-link" href="#contenido">Saltar al contenido</a>
      <header className="header" id="inicio">
        <div className="wrap header-inner">
          <Brand />
          <nav className="main-nav" aria-label="Menú principal">
            <a href="#cotiza">Cotiza</a>
            <a href="#nosotros">Nosotros</a>
            <button className="button button-outline account-trigger" type="button" onClick={() => openAccount("login")}>
              <UserRound size={16} aria-hidden="true" />{profile ? "Mi cuenta" : "Inicio de sesión"}
            </button>
          </nav>
        </div>
      </header>

      <main id="contenido">
        <section className="wrap hero" aria-label="Promociones" aria-roledescription="carrusel">
          <div className="hero-banner">
            <div className="hero-content" aria-live="polite">
              <span className="hero-label"><span className="hero-label-dot" />{hero.label}</span>
              <h1>{hero.title}</h1>
              <p>{hero.text}</p>
              <a className="button button-light" href="#cotiza" onClick={() => { setPlan(hero.plan); setResult(null); setQuoteError(""); }}>
                Cotizar plan
              </a>
            </div>
            <div className="hero-picture"><img src={hero.image} alt={hero.alt} fetchPriority="high" /></div>
          </div>
          <div className="carousel-controls">
            <div className="carousel-dots" aria-label="Elegir promoción">
              {promotions.map((promotion, index) => (
                <button type="button" key={promotion.label} aria-label={promotion.label} aria-pressed={index === slide} onClick={() => setSlide(index)} />
              ))}
            </div>
            <span className="slide-position">{slide + 1} de {promotions.length}</span>
            <button className="icon-button" type="button" aria-label="Promoción anterior" onClick={() => changeSlide(-1)}><ArrowLeft size={18} aria-hidden="true" /></button>
            <button className="icon-button" type="button" aria-label="Promoción siguiente" onClick={() => changeSlide(1)}><ArrowRight size={18} aria-hidden="true" /></button>
          </div>
        </section>

        <section className="wrap section quote-section" id="cotiza" aria-labelledby="quote-title">
          <div className="section-title">
            <span className="section-icon"><Calculator size={20} aria-hidden="true" /></span>
            <div><h2 id="quote-title">Cotiza tu seguro</h2><p>Compara el costo mensual según tu edad, plan y cargas.</p></div>
          </div>
          <form className="card quote-form" onSubmit={updateQuote} noValidate>
            <div className="quote-fields">
              <label>Edad de la persona titular <input name="age" type="number" inputMode="numeric" min="18" max="70" step="1" placeholder="18 a 70 años" required /></label>
              <label>Plan de salud <span className="select-wrap"><select name="plan" required value={plan} onChange={(event) => setPlan(event.target.value as PlanId | "")}>
                <option value="">Selecciona un plan</option>
                {Object.entries(plans).map(([key, item]) => <option value={key} key={key}>{item.name}</option>)}
              </select><ChevronDown aria-hidden="true" size={16} /></span></label>
              <label>Cargas <span className="select-wrap"><select name="dependents" defaultValue="0" required>
                {[0, 1, 2, 3, 4].map((count) => <option key={count} value={count}>{count === 0 ? "Sin cargas" : count === 1 ? "1 carga" : `${count} cargas`}</option>)}
              </select><ChevronDown aria-hidden="true" size={16} /></span></label>
              <button className="button button-primary" type="submit">Calcular cotización</button>
            </div>
            {quoteError && <p className="notice error" role="alert">{quoteError}</p>}
            {result && <div className="quote-result" role="status">
              <div><strong>Plan {plans[quotedPlan].name}</strong><span className="price">{currency.format(result.total)} <small>al mes</small></span></div>
              <dl>
                <div><dt>Tarifa base</dt><dd>{currency.format(result.base)}</dd></div>
                <div><dt>Recargo por edad</dt><dd>{currency.format(result.ageCharge)}</dd></div>
                <div><dt>Costo de las cargas</dt><dd>{currency.format(result.familyCharge)}</dd></div>
                {result.promotion > 0 && <div className="promotion-total"><dt>Primer mes con descuento</dt><dd>{currency.format(result.firstMonth)}</dd></div>}
              </dl>
            </div>}
            <details className="rules"><summary>Ver reglas de la cotización</summary>
              <ul>
                <li>Edad admitida de 18 a 70 años inclusive. Se permiten de 0 a 4 cargas.</li>
                <li>Tarifas base mensuales de $17.990 para Esencial, $27.990 para Plus y $35.990 para Familiar.</li>
                <li>Recargo por edad de $0 entre 18 y 39 años, $6.500 entre 40 y 59, y $12.000 entre 60 y 70.</li>
                <li>Cada carga agrega $8.500. El plan Familiar con una o más cargas recibe un descuento del 10 % sobre el total del primer mes.</li>
              </ul>
            </details>
          </form>
        </section>

        <section className="gallery-band" id="nosotros" aria-labelledby="gallery-title">
          <div className="wrap section">
            <div className="section-title">
              <span className="section-icon"><Images size={20} aria-hidden="true" /></span>
              <div><h2 id="gallery-title">Nosotros</h2><p>Conoce la atención presencial, el bienestar y la atención en línea de Valle Salud.</p></div>
            </div>
            <div className="filters" aria-label="Filtrar galería de imágenes">
              {["Todas", "Atención presencial", "Bienestar", "Telemedicina"].map((filter) => (
                <button className="filter" type="button" key={filter} aria-pressed={filter === category} onClick={() => setCategory(filter)}>{filter}</button>
              ))}
            </div>
            <div className="gallery-grid">
              {photos.filter((item) => category === "Todas" || (item.category === category && item.id !== "centro")).map((item) => (
                <button className="gallery-card" type="button" key={item.id} onClick={() => { setPhoto(item); galleryModal.current?.showModal(); }}>
                  <img src={`/media/${item.id}.webp`} alt={item.alt} loading="lazy" />
                  <span className="image-caption"><span><strong>{item.label}</strong><small>{item.category}</small></span><Plus size={19} aria-hidden="true" /></span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="wrap section contact-section" id="contacto" aria-labelledby="contact-title">
          <div className="contact-intro">
            <div className="section-title">
              <span className="section-icon"><Mail size={20} aria-hidden="true" /></span>
              <div><h2 id="contact-title">Contáctanos</h2><p>Envía una consulta sobre planes, cotizaciones o el portal.</p></div>
            </div>
            <p className="demo-note"><ShieldCheck size={18} aria-hidden="true" /> Este es un portal de práctica. Completa el formulario con datos ficticios.</p>
          </div>
          <form className="card contact-form" onSubmit={submitContact}>
            <div className="two-fields">
              <label>Nombre <input name="name" minLength={2} maxLength={80} placeholder="Ej. Catalina Soto" required /></label>
              <label>Correo electrónico <input type="email" name="email" maxLength={254} placeholder="catalina@example.com" required /></label>
            </div>
            <label>Motivo <span className="select-wrap"><select name="subject" defaultValue="" required>
              <option value="">Selecciona un motivo</option>{subjects.map((subject) => <option key={subject}>{subject}</option>)}
            </select><ChevronDown aria-hidden="true" size={16} /></span></label>
            <label>Mensaje <textarea name="message" rows={4} minLength={10} maxLength={500} placeholder="Escribe entre 10 y 500 caracteres" onChange={(event) => setMessageLength(event.target.value.length)} required /><small className="counter">{messageLength}/500 caracteres</small></label>
            <label className="check-label"><input type="checkbox" name="consent" required /> Confirmo que usé datos ficticios.</label>
            {contactError && <p className="notice error" role="alert">{contactError}</p>}
            {ticket && <p className="notice success" role="status"><Check size={16} aria-hidden="true" /> Solicitud registrada. Folio <strong>{ticket}</strong>.</p>}
            <button className="button button-primary" type="submit" disabled={contactBusy}>{contactBusy ? "Enviando…" : "Enviar consulta"}</button>
          </form>
        </section>
      </main>

      <footer className="footer"><div className="wrap footer-inner"><Brand /><p>Aseguradora ficticia · Portal de práctica QA</p><a href="#contacto">Contacto</a></div></footer>

      <dialog className={mode === "registro" && !profile ? "modal account-modal registration-modal" : "modal account-modal"} ref={authModal} aria-labelledby="account-title" onCancel={(event) => { if (authBusy) event.preventDefault(); }}>
        <div className="modal-inner">
          <button className="icon-button modal-close" type="button" aria-label="Cerrar ventana de cuenta" onClick={() => authModal.current?.close()} disabled={authBusy}><X size={20} aria-hidden="true" /></button>
          <span className="section-icon"><UserRound size={20} aria-hidden="true" /></span>
          <h2 id="account-title">{profile ? "Mi cuenta" : mode === "registro" ? "Crear cuenta" : "Inicio de sesión"}</h2>
          {accountMessage && <p className="notice success" role="status">{accountMessage}</p>}
          {accountError && <p className="notice error" role="alert">{accountError}</p>}
          {profile ? (
            <div className="profile">
              <p>Hola, <strong>{[profile.name, profile.surname].filter(Boolean).join(" ")}</strong>.</p>
              {profile.username && <p>Usuario <strong>{profile.username}</strong></p>}
              <p>{profile.email}</p>
              <button type="button" className="button button-primary" disabled={authBusy} onClick={logout}>Cerrar sesión del portal</button>
            </div>
          ) : (
            <>
              <p className="modal-description">Usa datos ficticios y una clave creada para esta práctica.</p>
              <form className="account-form" key={mode} onSubmit={submitAccount}>
                {mode === "registro" ? (
                  <div className="two-fields registration-fields">
                    <label>Nombre <input name="name" minLength={2} maxLength={80} autoComplete="given-name" required /></label>
                    <label>Apellido <input name="surname" maxLength={80} autoComplete="family-name" required /></label>
                    <label>Usuario <input name="username" maxLength={40} pattern={usernamePattern} title="Usa letras, números, puntos, guiones o guiones bajos." autoComplete="username" required /></label>
                    <div className="registration-key">
                      <label>Clave <input name="password" type="password" minLength={2} maxLength={5} pattern={registrationPasswordPattern} title={registrationPasswordHelp} aria-describedby="registration-password-help" autoComplete="new-password" required /></label>
                      <small id="registration-password-help">{registrationPasswordHelp}</small>
                    </div>
                    <label>Correo electrónico <input name="email" type="email" maxLength={254} autoComplete="email" placeholder="qa@example.com" required /></label>
                    <label>País <input name="country" maxLength={80} autoComplete="country-name" required /></label>
                    <label>Número de identificación <input name="identificationNumber" maxLength={40} autoComplete="off" required /></label>
                    <label>Edad <input name="age" type="number" inputMode="numeric" min="0" step="1" required /></label>
                    <label>Cargas familiares <input name="dependents" type="number" inputMode="numeric" min="0" step="1" defaultValue="0" required /></label>
                    <label>Teléfono <input name="phone" type="tel" maxLength={32} autoComplete="tel" required /></label>
                  </div>
                ) : (
                  <>
                    <label>Usuario o correo electrónico <input name="identifier" defaultValue={registeredUsername} maxLength={254} autoComplete="username" required /></label>
                    <label>Clave <input name="password" type="password" maxLength={128} autoComplete="current-password" required /></label>
                  </>
                )}
                <button type="submit" className="button button-primary" disabled={authBusy}>{authBusy ? "Procesando…" : mode === "registro" ? "Registrarme" : "Iniciar sesión"}</button>
              </form>
              <button className="text-button" type="button" disabled={authBusy} onClick={() => openAccount(mode === "login" ? "registro" : "login")}>{mode === "login" ? "Crear una cuenta" : "Ya tengo una cuenta"}</button>
            </>
          )}
        </div>
      </dialog>

      <dialog className="modal image-modal" ref={galleryModal} aria-labelledby="photo-title">
        <button className="icon-button modal-close" type="button" aria-label="Cerrar imagen" onClick={() => galleryModal.current?.close()}><X size={20} aria-hidden="true" /></button>
        {photo && <figure><img src={`/media/${photo.id}.webp`} alt={photo.alt} /><figcaption id="photo-title">{photo.label}</figcaption></figure>}
      </dialog>
    </>
  );
}
