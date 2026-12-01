import { ref } from 'vue'
import type { IAsistencia } from '../interfaces/IAsistencia'
import { useSesion } from './useSesion'

const CLAVE = 'asistencias-kiseki'

function cargar(): IAsistencia[] {
  try {
    const guardado = localStorage.getItem(CLAVE)
    if (guardado) return JSON.parse(guardado) as IAsistencia[]
  } catch {
    // sin almacenamiento disponible: se empieza sin asistencias
  }
  return []
}

const asistencias = ref<IAsistencia[]>(cargar())

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(asistencias.value))
  } catch {
    // si no se puede guardar, sigue funcionando en memoria
  }
}

export function useAsistencia() {
  const { usuarioActual } = useSesion()

  const miCorreo = () => usuarioActual.value?.correo.toLowerCase()

  // ¿El usuario con sesión ya confirmó este evento?
  const estaRegistrado = (eventoId: number): boolean =>
    asistencias.value.some(
      a => a.eventoId === eventoId && a.correo.toLowerCase() === miCorreo()
    )

  const registrar = (eventoId: number): boolean => {
    if (!usuarioActual.value) return false
    if (estaRegistrado(eventoId)) return true

    asistencias.value.push({
      eventoId,
      correo: usuarioActual.value.correo,
      fecha: new Date().toISOString()
    })
    guardar()
    return true
  }

  const cancelar = (eventoId: number) => {
    asistencias.value = asistencias.value.filter(
      a => !(a.eventoId === eventoId && a.correo.toLowerCase() === miCorreo())
    )
    guardar()
  }

  const totalAsistentes = (eventoId: number): number =>
    asistencias.value.filter(a => a.eventoId === eventoId).length

  return { asistencias, estaRegistrado, registrar, cancelar, totalAsistentes }
}