<template>
  <section class="tienda">
    <h1 class="titulo">Tienda</h1>
    <p class="subtitulo">Productos de anime organizados por categoría.</p>

      <div class="filtros">
  <RouterLink
    v-for="op in opciones"
    :key="op"
    :to="op === 'Todos' || categoriaActiva === op ? '/tienda' : `/tienda/${normalizar(op)}`"
    class="filtro"
    :class="{ activo: op === 'Todos' ? categoriaActiva === '' : categoriaActiva === op }"
  >
    {{ op }}
  </RouterLink>
</div>



    <div class="grid">
      <TarjetaProducto
        v-for="producto in productosFiltrados"
        :key="producto.id"
        :producto="producto"
        :puede-agregar="estaLogueado"
        @agregar="alAgregar"
      />
    </div>

    <Transition name="aviso">
      <div v-if="mensaje" class="toast">{{ mensaje }}</div>
    </Transition>
  </section>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { useRoute } from 'vue-router'
import type { IProducto, CategoriaProducto } from '../interfaces/IProducto'
import { productos } from '../data/productos'
import { useCarrito } from '../composables/useCarrito'
import { normalizar } from '../utils/normalizar'
import TarjetaProducto from '../components/TarjetaProducto.vue'
import { useSesion } from '../composables/useSesion'
import { useLoginModal } from '../composables/useLoginModal'

const route = useRoute()
const { agregar } = useCarrito()
const { abrirLogin } = useLoginModal()
const { estaLogueado } = useSesion()

const mensaje = ref('')
let temporizador: ReturnType<typeof setTimeout> | undefined

const categorias = computed(() => [...new Set(productos.map(p => p.categoria))])

const opciones = computed(() => [...categorias.value, 'Todos'])


const categoriaActiva = computed<CategoriaProducto | ''>(() => {
  const param = String(route.params.categoria ?? '')
  return categorias.value.find(c => normalizar(c) === normalizar(param)) ?? ''
})

const productosFiltrados = computed(() =>
  categoriaActiva.value === ''
    ? productos
    : productos.filter(p => p.categoria === categoriaActiva.value)
)

const alAgregar = (producto: IProducto) => {
  if (!estaLogueado.value) {
    abrirLogin()
    return
  }
  agregar(producto)
  mensaje.value = `✔ ${producto.nombre} se agregó al carrito`
  clearTimeout(temporizador)
  temporizador = setTimeout(() => {
    mensaje.value = ''
  }, 1800)
}

</script>

<style scoped>
.tienda {
  max-width: 1400px;
  margin: 0 auto;
  padding: 30px;
  background: linear-gradient(145deg, #ffffff 0%, #f0ebeb 100%);
  border-radius: 20px;
  box-shadow: 0 20px 60px rgba(60, 20, 30, 0.4);
}

.titulo {
  text-align: center;
  color: var(--texto);
  font-size: 2.4rem;
}

.subtitulo {
  text-align: center;
  color: var(--texto-suave);
  margin-bottom: 20px;
}

.filtros {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 14px;
  margin-bottom: 25px;
}


.filtro {
  padding: 8px 18px;
  border: 2px solid var(--color-principal);
  border-radius: 30px;
  color: var(--color-principal);
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s;
}

.filtro:hover {
  background: rgba(196, 32, 55, 0.1);
}

.filtro.activo {
  background: var(--color-principal);
  color: #ffffff;
}









.grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 22px;
}

.toast {
  position: fixed;
  bottom: 30px;
  left: 50%;
  transform: translateX(-50%);
  padding: 12px 24px;
  border-radius: 30px;
  background: var(--texto);
  color: #ffffff;
  font-weight: 600;
  box-shadow: 0 10px 30px rgba(36, 22, 24, 0.4);
  z-index: 200;
}

.aviso-enter-active,
.aviso-leave-active {
  transition: opacity 0.3s;
}

.aviso-enter-from,
.aviso-leave-to {
  opacity: 0;
}
</style>