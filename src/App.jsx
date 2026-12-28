import React, { useEffect, useMemo, useState } from 'react'
import {
  Cpu,
  Wrench,
  Lock,
  LogOut,
  Plus,
  Trash2,
  ExternalLink,
  MessageCircle,
  Search,
  X,
  Check,
} from 'lucide-react'
import { supabase } from './supabaseClient'

const WHATSAPP_NUMBER = '5491100000000' // Reemplazá por tu número real sin + ni espacios

const INITIAL_SERVICES = [
  { name: 'Diagnóstico general', description: 'Revisión de hardware, temperaturas y disco', price: 15000 },
  { name: 'Mantenimiento + pasta térmica', description: 'Limpieza interna, coolers y cambio de pasta', price: 28000 },
  { name: 'Instalación OS + migración SSD', description: 'Clonado o instalación limpia con drivers', price: 32000 },
]

export default function App() {
  const [session, setSession] = useState(null)
  const [listings, setListings] = useState([])
  const [services, setServices] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('Todas')

  // Modal de login Admin (discreto, no expuesto como pestaña pública)
  const [showAuthModal, setShowAuthModal] = useState(false)
  const [showAdminDrawer, setShowAdminDrawer] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authError, setAuthError] = useState('')
  const [statusMsg, setStatusMsg] = useState('')

  // Formulario nueva publicación
  const [form, setForm] = useState({
    title: '',
    category: 'Notebook',
    price: '',
    specs: '',
    condition: 'Refurbished / Testado',
    image_url: '',
    marketplace_url: '',
  })

  // Edición rápida de precios de diagnóstico
  const [serviceDrafts, setServiceDrafts] = useState({})

  async function loadData() {
    setLoading(true)
    const [{ data: listingsData }, { data: servicesData }] = await Promise.all([
      supabase.from('listings').select('*').order('created_at', { ascending: false }),
      supabase.from('services').select('*').order('id', { ascending: true }),
    ])

    setListings(listingsData ?? [])
    setServices(servicesData ?? [])

    const drafts = {}
    for (const s of servicesData ?? []) {
      drafts[s.id] = s.price
    }
    setServiceDrafts(drafts)
    setLoading(false)
  }

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session ?? null)
    })

    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null)
      if (!nextSession) setShowAdminDrawer(false)
    })

    loadData()
    return () => sub.subscription.unsubscribe()
  }, [])

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setAuthError('Credenciales inválidas o usuario no autorizado.')
      return
    }
    setEmail('')
    setPassword('')
    setShowAuthModal(false)
    setShowAdminDrawer(true)
  }

  async function handleLogout() {
    await supabase.auth.signOut()
    setStatusMsg('Sesión cerrada.')
  }

  async function handleCreateListing(e) {
    e.preventDefault()
    setStatusMsg('')
    const payload = {
      title: form.title.trim(),
      category: form.category,
      price: Number(form.price),
      specs: form.specs.trim(),
      condition: form.condition.trim(),
      image_url: form.image_url.trim() || null,
      marketplace_url: form.marketplace_url.trim() || null,
    }
    const { error } = await supabase.from('listings').insert([payload])
    if (error) {
      setStatusMsg(`Error al publicar: ${error.message}`)
      return
    }
    setForm({
      title: '',
      category: 'Notebook',
      price: '',
      specs: '',
      condition: 'Refurbished / Testado',
      image_url: '',
      marketplace_url: '',
    })
    setStatusMsg('Publicación guardada en Supabase.')
    await loadData()
  }

  async function handleDeleteListing(id) {
    const { error } = await supabase.from('listings').delete().eq('id', id)
    if (!error) {
      setListings((prev) => prev.filter((item) => item.id !== id))
    }
  }

  async function handleSeedServices() {
    const { error } = await supabase.from('services').insert(INITIAL_SERVICES)
    if (!error) {
      setStatusMsg('Servicios base cargados.')
      await loadData()
    }
  }

  async function handleSaveServicePrice(serviceId) {
    const nextPrice = Number(serviceDrafts[serviceId])
    if (Number.isNaN(nextPrice) || nextPrice < 0) return
    const { error } = await supabase
      .from('services')
      .update({ price: nextPrice })
      .eq('id', serviceId)
    if (!error) {
      setStatusMsg('Precio de servicio actualizado.')
      await loadData()
    }
  }

  const categories = useMemo(() => {
    const set = new Set(['Todas', ...listings.map((l) => l.category).filter(Boolean)])
    return Array.from(set)
  }, [listings])

  const filteredListings = useMemo(() => {
    return listings.filter((item) => {
      const matchesCat = categoryFilter === 'Todas' || item.category === categoryFilter
      const q = search.trim().toLowerCase()
      const matchesText =
        !q ||
        item.title?.toLowerCase().includes(q) ||
        item.specs?.toLowerCase().includes(q)
      return matchesCat && matchesText
    })
  }, [listings, categoryFilter, search])

  const waUrl = (text) =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`

  return (
    <div className="min-h-screen bg-[#070b09] text-zinc-100 selection:bg-emerald-500/30">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b border-emerald-500/15 bg-[#070b09]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-emerald-400/40 bg-emerald-500/10 text-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.2)]">
              <Cpu className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-white">Elentech</span>
              <p className="text-[11px] text-emerald-400/80">Hardware & Diagnóstico</p>
            </div>
          </div>

          <nav className="flex items-center gap-5 text-sm text-zinc-300">
            <a href="#catalogo" className="hover:text-emerald-400 transition">Catálogo</a>
            <a href="#diagnostico" className="hover:text-emerald-400 transition">Diagnóstico</a>
            <a
              href={waUrl('Hola Elentech! Quiero consultar por un equipo o diagnóstico.')}
              target="_blank"
              rel="noreferrer"
              className="rounded-lg bg-emerald-500 px-3.5 py-1.5 font-medium text-zinc-950 hover:bg-emerald-400 transition"
            >
              WhatsApp
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-emerald-500/10 py-16">
        <div className="pointer-events-none absolute -top-24 left-1/2 h-72 w-72 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-4">
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-300">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Stock verificado & servicio técnico transparente
          </span>
          <h1 className="mt-5 max-w-2xl text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
            Notebooks listas para usar y{' '}
            <span className="text-emerald-400">diagnósticos claros</span>.
          </h1>
          <p className="mt-4 max-w-xl text-zinc-400">
            Consultá disponibilidad directa por WhatsApp, revisá el enlace de Marketplace o pedí turno de taller sin sorpresas.
          </p>
        </div>
      </section>

      {/* Catálogo */}
      <main id="catalogo" className="mx-auto max-w-6xl space-y-16 px-4 py-12">
        <section>
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-2xl font-bold text-white">Equipos en venta</h2>
              <p className="text-sm text-zinc-400">Publicaciones activas persistidas en base de datos.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar modelo o specs..."
                  className="rounded-lg border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-white outline-none focus:border-emerald-500"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
              >
                {categories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </div>

          {loading ? (
            <p className="mt-8 text-sm text-zinc-400">Cargando catálogo...</p>
          ) : filteredListings.length === 0 ? (
            <div className="mt-8 rounded-xl border border-dashed border-zinc-800 p-10 text-center text-sm text-zinc-400">
              No hay equipos publicados todavía con ese filtro.
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredListings.map((item) => (
                <article
                  key={item.id}
                  className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-emerald-500/15 bg-[#0c1310] transition hover:-translate-y-0.5 hover:border-emerald-400/45 hover:shadow-[0_0_30px_rgba(16,185,129,0.12)]"
                >
                  <div>
                    <div className="aspect-video w-full overflow-hidden bg-zinc-900">
                      {item.image_url ? (
                        <img
                          src={item.image_url}
                          alt={item.title}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-xs text-zinc-500">
                          Sin foto cargada
                        </div>
                      )}
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-300">
                          {item.category}
                        </span>
                        {item.condition && (
                          <span className="text-xs text-zinc-400">{item.condition}</span>
                        )}
                      </div>
                      <h3 className="mt-3 text-lg font-semibold text-white">{item.title}</h3>
                      {item.specs && (
                        <p className="mt-1.5 text-sm text-zinc-400">{item.specs}</p>
                      )}
                      <p className="mt-4 text-2xl font-bold text-emerald-400">
                        ${Number(item.price).toLocaleString('es-AR')}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2 border-t border-zinc-800/80 p-4">
                    <a
                      href={waUrl(`Hola Elentech! Me interesa: ${item.title}`)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition"
                    >
                      <MessageCircle className="h-4 w-4" />
                      WhatsApp
                    </a>
                    {item.marketplace_url && (
                      <a
                        href={item.marketplace_url}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-sm font-medium text-emerald-300 hover:bg-emerald-500/20 transition"
                      >
                        <ExternalLink className="h-4 w-4" />
                        Marketplace
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Precios de Diagnóstico */}
        <section id="diagnostico">
          <div className="flex items-center gap-2">
            <Wrench className="h-5 w-5 text-emerald-400" />
            <h2 className="text-2xl font-bold text-white">Precios de diagnóstico y servicio</h2>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {services.map((srv) => (
              <div
                key={srv.id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-[#0c1310] p-5"
              >
                <div>
                  <h3 className="font-semibold text-white">{srv.name}</h3>
                  <p className="mt-1 text-sm text-zinc-400">{srv.description}</p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-zinc-800/80 pt-4">
                  <span className="text-xl font-bold text-emerald-400">
                    ${Number(srv.price).toLocaleString('es-AR')}
                  </span>
                  <a
                    href={waUrl(`Hola Elentech! Quiero consultar por: ${srv.name}`)}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-lg border border-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 hover:border-emerald-400 hover:text-emerald-300 transition"
                  >
                    Coordinar
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

      {/* Footer con acceso discreto de Admin */}
      <footer className="border-t border-zinc-900 py-8 text-sm text-zinc-500">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4">
          <span>Elentech — Buenos Aires</span>
          <button
            type="button"
            onClick={() => (session ? setShowAdminDrawer(true) : setShowAuthModal(true))}
            className="inline-flex items-center gap-1.5 text-xs text-zinc-600 hover:text-emerald-400 transition"
          >
            <Lock className="h-3.5 w-3.5" />
            {session ? 'Panel Admin' : 'Acceso'}
          </button>
        </div>
      </footer>

      {/* Modal Login Admin */}
      {showAuthModal && !session && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleLogin}
            className="w-full max-w-sm space-y-4 rounded-2xl border border-emerald-500/25 bg-[#0c1310] p-6"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-white">Ingreso Admin</h3>
              <button type="button" onClick={() => setShowAuthModal(false)}>
                <X className="h-5 w-5 text-zinc-400" />
              </button>
            </div>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email del administrador"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
              className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-emerald-500"
            />
            {authError && <p className="text-xs text-red-400">{authError}</p>}
            <button
              type="submit"
              className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
            >
              Iniciar sesión
            </button>
          </form>
        </div>
      )}

      {/* Drawer Panel Admin (solo autenticado) */}
      {session && showAdminDrawer && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/70 backdrop-blur-sm">
          <div className="h-full w-full max-w-lg overflow-y-auto border-l border-emerald-500/20 bg-[#0a100d] p-6 space-y-8">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
              <div>
                <h3 className="text-lg font-bold text-white">Panel Admin — Elentech</h3>
                <p className="text-xs text-emerald-400">{session.user.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 px-2.5 py-1.5 text-xs text-zinc-300 hover:border-red-400 hover:text-red-300"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Salir
                </button>
                <button type="button" onClick={() => setShowAdminDrawer(false)}>
                  <X className="h-5 w-5 text-zinc-400" />
                </button>
              </div>
            </div>

            {statusMsg && (
              <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                {statusMsg}
              </div>
            )}

            {/* Subir publicación */}
            <form onSubmit={handleCreateListing} className="space-y-3">
              <h4 className="flex items-center gap-1.5 text-sm font-semibold text-white">
                <Plus className="h-4 w-4 text-emerald-400" />
                Nueva publicación
              </h4>
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Ej: Dell Latitude 5420 i5 16GB SSD 512GB"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                >
                  <option>Notebook</option>
                  <option>Desktop</option>
                  <option>Componentes</option>
                </select>
                <input
                  required
                  type="number"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="Precio ARS"
                  className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
                />
              </div>
              <input
                value={form.specs}
                onChange={(e) => setForm({ ...form, specs: e.target.value })}
                placeholder="Specs resumidas (batería, pantalla, garantía)"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <input
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                placeholder="URL de foto (opcional)"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <input
                value={form.marketplace_url}
                onChange={(e) => setForm({ ...form, marketplace_url: e.target.value })}
                placeholder="Link de Facebook Marketplace (opcional)"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm text-white"
              />
              <button
                type="submit"
                className="w-full rounded-lg bg-emerald-500 py-2 text-sm font-semibold text-zinc-950 hover:bg-emerald-400"
              >
                Publicar equipo
              </button>
            </form>

            {/* Gestionar precios de diagnóstico */}
            <div className="space-y-3 border-t border-zinc-800 pt-6">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-white">Precios de diagnóstico</h4>
                {services.length === 0 && (
                  <button
                    type="button"
                    onClick={handleSeedServices}
                    className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-xs text-emerald-300 hover:bg-emerald-500/25"
                  >
                    Cargar base
                  </button>
                )}
              </div>
              {services.map((srv) => (
                <div key={srv.id} className="flex items-center gap-2">
                  <span className="flex-1 text-sm text-zinc-300">{srv.name}</span>
                  <input
                    type="number"
                    value={serviceDrafts[srv.id] ?? srv.price}
                    onChange={(e) =>
                      setServiceDrafts((prev) => ({ ...prev, [srv.id]: e.target.value }))
                    }
                    className="w-28 rounded-lg border border-zinc-800 bg-zinc-950 px-2.5 py-1.5 text-sm text-white"
                  />
                  <button
                    type="button"
                    onClick={() => handleSaveServicePrice(srv.id)}
                    className="rounded-lg bg-emerald-500/20 p-2 text-emerald-300 hover:bg-emerald-500/30"
                    title="Guardar precio"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>

            {/* Borrar publicaciones */}
            <div className="space-y-2 border-t border-zinc-800 pt-6">
              <h4 className="text-sm font-semibold text-white">Publicaciones activas</h4>
              {listings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-800/80 bg-zinc-950 px-3 py-2 text-sm"
                >
                  <span className="truncate pr-2 text-zinc-200">{item.title}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteListing(item.id)}
                    className="text-zinc-500 hover:text-red-400"
                    title="Eliminar"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}