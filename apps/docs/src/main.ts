import { createApp } from 'vue'
import App from './App.vue'
import { RouterLink, RouterView } from './router-shim'
import './styles.css'

const app = createApp(App)
app.component('RouterLink', RouterLink)
app.component('RouterView', RouterView)
app.mount('#app')
