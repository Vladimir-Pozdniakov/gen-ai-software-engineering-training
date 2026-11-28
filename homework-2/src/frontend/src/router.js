import { createRouter, createWebHashHistory } from 'vue-router'
import TicketList from './views/TicketList.vue'
import TicketForm from './views/TicketForm.vue'
import TicketDetail from './views/TicketDetail.vue'
import ImportView from './views/ImportView.vue'

export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'list', component: TicketList },
    { path: '/new', name: 'new', component: TicketForm },
    { path: '/import', name: 'import', component: ImportView },
    { path: '/tickets/:id', name: 'detail', component: TicketDetail, props: true },
    { path: '/tickets/:id/edit', name: 'edit', component: TicketForm, props: true },
  ],
})
