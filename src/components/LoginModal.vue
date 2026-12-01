<template>
  <Teleport to="body">
    <Transition name="fade">
      <div
        v-if="mostrarLogin"
        class="overlay"
        @click.self="cerrarLogin"
      >
        <div class="modal" role="dialog" aria-modal="true" aria-label="Iniciar sesión">
          <div class="modal-header">
            <h2 class="modal-title">Iniciar sesión</h2>
            <button type="button" class="btn-cerrar" aria-label="Cerrar" @click="cerrarLogin">
              ✕
            </button>
          </div>

          
          <div v-if="metodo === null" class="opciones">
            <p class="subtitulo">Elige cómo quieres iniciar sesión</p>

            <button type="button" class="btn-opcion btn-principal" @click="metodo = 'correo'">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none"
                   stroke="currentColor" stroke-width="2" stroke-linecap="round"
                   stroke-linejoin="round" aria-hidden="true">
                <rect x="3" y="5" width="18" height="14" rx="3" />
                <path d="M3 7l9 6 9-6" />
              </svg>
              Continuar con correo
            </button>

         <div ref="botonGoogle" class="google-boton"></div>

            <div class="separador"><span>o</span></div>

            <p class="registro-link">
              ¿No tienes cuenta?
              <RouterLink to="/registro" @click="cerrarLogin">Regístrate</RouterLink>
            </p>
          </div>

          <!-- Paso 2: formulario con correo y contraseña -->
          <form v-else class="login-form" @submit.prevent="enviar" novalidate>
            <div class="campo">
              <label>Correo electrónico</label>
              <input v-model="form.correo" type="email" placeholder="correo@ejemplo.com" />
              <small v-if="intentoEnvio && errores.correo" class="error">{{ errores.correo }}</small>
            </div>

            <div class="campo">
              <label>Contraseña</label>
              <input v-model="form.contrasena" type="password" placeholder="Tu contraseña" />
              <small v-if="intentoEnvio && errores.contrasena" class="error">{{ errores.contrasena }}</small>
            </div>

            <p v-if="errorLogin" class="error-general">{{ errorLogin }}</p>

            <button type="submit" class="btn-opcion btn-principal">Iniciar sesión</button>

            <button type="button" class="btn-regresar" @click="regresar">
              ← Elegir otro método
            </button>

            <p class="registro-link">
              ¿No tienes cuenta?
              <RouterLink to="/registro" @click="cerrarLogin">Regístrate</RouterLink>
            </p>
          </form>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, onMounted, onUnmounted } from 'vue'
import { useSesion } from '../composables/useSesion'
import { useLoginModal } from '../composables/useLoginModal'

const { iniciarSesion, iniciarSesionConGoogle } = useSesion()
const { mostrarLogin, cerrarLogin } = useLoginModal()

// Si prefieres ir directo al formulario (como en la imagen), cambia null por 'correo'
const metodo = ref<'correo' | null>(null)
const intentoEnvio = ref(false)
const errorLogin = ref('')

const form = reactive({
  correo: '',
  contrasena: ''
})


const errores = computed(() => ({
  correo: form.correo.trim() === '' ? 'El correo es obligatorio' : '',
  contrasena: form.contrasena === '' ? 'La contraseña es obligatoria' : ''
}))

const formularioValido = computed(() =>
  Object.values(errores.value).every(e => e === '')
)

const enviar = () => {
  intentoEnvio.value = true
  errorLogin.value = ''
  if (!formularioValido.value) return

  const correcto = iniciarSesion(form.correo, form.contrasena)
  if (!correcto) {
    errorLogin.value = 'Correo o contraseña incorrectos'
    return
  }
  cerrarLogin()
}

const regresar = () => {
  metodo.value = null
  intentoEnvio.value = false
  errorLogin.value = ''
  form.correo = ''
  form.contrasena = ''
}

const reiniciar = () => {
  regresar()
}

// ---------- Inicio de sesión con Google ----------
const botonGoogle = ref<HTMLElement | null>(null)
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string
let googleInicializado = false

// Google devuelve un token (JWT); aquí se lee el nombre y el correo
function leerToken(token: string) {
  const base64 = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const json = decodeURIComponent(
    atob(base64)
      .split('')
      .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
      .join('')
  )
  return JSON.parse(json)
}

function alRecibirGoogle(respuesta: { credential: string }) {
  const datos = leerToken(respuesta.credential)
  iniciarSesionConGoogle({
    correo: datos.email,
    nombre: datos.given_name ?? datos.name,
    apellidos: datos.family_name ?? ''
  })
  cerrarLogin()
}

function pintarBotonGoogle(intentos = 0) {
  if (!botonGoogle.value) return

  const google = (window as any).google
  // El script de Google puede tardar un poco en cargar: se reintenta
  if (!google) {
    if (intentos < 20) setTimeout(() => pintarBotonGoogle(intentos + 1), 250)
    return
  }

  if (!googleInicializado) {
    google.accounts.id.initialize({
      client_id: CLIENT_ID,
      callback: alRecibirGoogle
    })
    googleInicializado = true
  }

  google.accounts.id.renderButton(botonGoogle.value, {
    theme: 'outline',
    size: 'large',
    width: 344,
    text: 'continue_with',
    locale: 'es'
  })
}

// Se dibuja al abrir la ventana y al volver a "elegir otro método"
watch([mostrarLogin, metodo], () => pintarBotonGoogle(), { flush: 'post' })




// Al abrir se bloquea el scroll de la página; al cerrar se limpia todo
watch(mostrarLogin, abierto => {
  document.body.style.overflow = abierto ? 'hidden' : 'auto'
  if (!abierto) reiniciar()
})

// Cerrar con la tecla Esc
const alPresionarTecla = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && mostrarLogin.value) cerrarLogin()
}

onMounted(() => window.addEventListener('keydown', alPresionarTecla))
onUnmounted(() => window.removeEventListener('keydown', alPresionarTecla))
</script>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  background: rgba(36, 22, 24, 0.65);
  backdrop-filter: blur(6px);
}

.modal {
  width: 100%;
  max-width: 400px;
  padding: 26px 28px;
  background: linear-gradient(145deg, #ffffff 0%, #f0ebeb 100%);
  border-radius: 20px;
  box-shadow: 0 30px 80px rgba(36, 22, 24, 0.5);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.modal-title {
  color: var(--texto);
  font-size: 1.4rem;
  font-weight: 700;
}

.btn-cerrar {
  background: none;
  border: none;
  color: var(--texto-suave);
  font-size: 1.3rem;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-cerrar:hover {
  color: var(--texto);
  transform: rotate(90deg);
}

.opciones,
.login-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.subtitulo {
  color: var(--texto-suave);
}

.btn-opcion {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.9);
  color: var(--texto);
  border: 2px solid #e3dcdc;
  border-radius: 12px;
  font-size: 1rem;
  font-weight: 600;
  font-family: 'Quicksand', sans-serif;
  cursor: pointer;
  transition: all 0.3s;
}

.btn-opcion:hover {
  border-color: var(--color-principal);
}

.btn-principal {
  background: linear-gradient(135deg, var(--color-principal), var(--color-principal-oscuro));
  color: #ffffff;
  border-color: transparent;
}

.btn-principal:hover {
  box-shadow: 0 5px 20px rgba(196, 32, 55, 0.3);
}
.separador {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--texto-suave);
}

.separador::before,
.separador::after {
  content: '';
  flex: 1;
  height: 1px;
  background: #e3dcdc;
}

.registro-link {
  text-align: center;
  color: var(--texto-suave);
  font-size: 0.95rem;
}

.registro-link a {
  color: var(--color-principal);
  font-weight: 700;
  text-decoration: none;
}

.registro-link a:hover {
  color: var(--texto);
}

.btn-regresar {
  background: none;
  border: none;
  color: var(--texto-suave);
  font-family: 'Quicksand', sans-serif;
  font-weight: 600;
  cursor: pointer;
}

.btn-regresar:hover {
  color: var(--texto);
}

.campo {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.campo label {
  color: var(--texto);
  font-weight: 600;
  font-size: 0.95rem;
}

.campo input {
  padding: 12px 14px;
  border: 2px solid #e3dcdc;
  border-radius: 12px;
  font-size: 1rem;
  font-family: 'Quicksand', sans-serif;
  background: rgba(255, 255, 255, 0.8);
  color: var(--texto);
}

.campo input:focus {
  outline: none;
  border-color: var(--color-principal);
  box-shadow: 0 0 15px rgba(196, 32, 55, 0.2);
}

.error {
  color: #b3392f;
  font-size: 0.85rem;
}

.error-general {
  text-align: center;
  color: #b3392f;
  font-weight: 600;
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

.google-boton {
  display: flex;
  justify-content: center;
}
</style>
