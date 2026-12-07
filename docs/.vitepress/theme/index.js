import DefaultTheme from 'vitepress/theme'
import Shot from './components/Shot.vue'
import ShotRow from './components/ShotRow.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('Shot', Shot)
    app.component('ShotRow', ShotRow)
  }
}
