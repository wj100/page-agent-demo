(function () {
  const STATUSES = ['已完成', '待处理', '已取消']
  const CUSTOMERS = ['张三', '李四', '王五', '赵六', '孙七', '周八', '吴九', '郑十', '陈一', '刘二']

  function seedOrders() {
    const orders = []
    const now = Date.now()
    for (let i = 1; i <= 20; i++) {
      const statusIdx = (i * 7) % 3
      orders.push({
        id: `#${String(i).padStart(3, '0')}`,
        customer: CUSTOMERS[(i * 3) % CUSTOMERS.length],
        amount: 200 + ((i * 137) % 2800),
        status: STATUSES[statusIdx],
        date: formatDate(new Date(now - i * 86400000)),
      })
    }
    return orders
  }

  function formatDate(d) {
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${y}-${m}-${day}`
  }

  window.__mockDB = {
    orders: seedOrders(),
    nextId: 21,
  }

  const $ = (sel) => document.querySelector(sel)
  const $$ = (sel) => Array.from(document.querySelectorAll(sel))

  const tbody = $('#orders-tbody')
  const emptyState = $('#empty-state')
  const filterSelect = $('#filter-status')
  const newOrderBtn = $('#btn-new-order')
  const modal = $('#modal-new-order')
  const form = $('#form-new-order')

  function statusChipClass(status) {
    if (status === '已完成') return 'status-chip status-完成'
    if (status === '待处理') return 'status-chip status-待处理'
    if (status === '已取消') return 'status-chip status-取消'
    return 'status-chip'
  }

  function currentFilter() {
    return filterSelect.value
  }

  function visibleOrders() {
    const filter = currentFilter()
    return filter === 'all'
      ? window.__mockDB.orders
      : window.__mockDB.orders.filter((o) => o.status === filter)
  }

  function renderOrders() {
    closeAllMenus()
    const rows = visibleOrders()
    tbody.innerHTML = ''

    if (rows.length === 0) {
      emptyState.hidden = false
      return
    }
    emptyState.hidden = true

    rows.forEach((order) => {
      const tr = document.createElement('tr')
      tr.dataset.id = order.id

      tr.appendChild(td(order.id, 'order-id'))
      tr.appendChild(td(order.customer))
      tr.appendChild(td(`¥${order.amount.toLocaleString('zh-CN')}`))

      const statusTd = document.createElement('td')
      const chip = document.createElement('span')
      chip.className = statusChipClass(order.status)
      chip.textContent = order.status
      statusTd.appendChild(chip)
      tr.appendChild(statusTd)

      tr.appendChild(td(order.date))

      const actionsTd = document.createElement('td')
      actionsTd.style.textAlign = 'right'
      const actions = document.createElement('div')
      actions.className = 'row-actions'
      const actionsBtn = document.createElement('button')
      actionsBtn.type = 'button'
      actionsBtn.className = 'row-actions-btn'
      actionsBtn.setAttribute('aria-label', `更多操作 ${order.id}`)
      actionsBtn.textContent = '⋮'
      actionsBtn.addEventListener('click', (e) => {
        e.stopPropagation()
        toggleMenu(actions, order)
      })
      actions.appendChild(actionsBtn)
      actionsTd.appendChild(actions)
      tr.appendChild(actionsTd)

      tbody.appendChild(tr)
    })
  }

  function td(text, className) {
    const el = document.createElement('td')
    if (className) el.className = className
    el.textContent = text
    return el
  }

  function closeAllMenus() {
    $$('.row-actions-menu').forEach((m) => m.remove())
  }

  function toggleMenu(actionsEl, order) {
    const existing = actionsEl.querySelector('.row-actions-menu')
    closeAllMenus()
    if (existing) return

    const menu = document.createElement('div')
    menu.className = 'row-actions-menu'
    menu.setAttribute('role', 'menu')

    if (order.status !== '已完成') {
      menu.appendChild(menuItem('标记为已完成', () => setStatus(order.id, '已完成')))
    }
    if (order.status !== '已取消') {
      menu.appendChild(menuItem('取消订单', () => setStatus(order.id, '已取消')))
    }
    menu.appendChild(menuItem('删除', () => deleteOrder(order.id), true))
    actionsEl.appendChild(menu)
  }

  function menuItem(label, onClick, danger) {
    const b = document.createElement('button')
    b.type = 'button'
    b.textContent = label
    if (danger) b.className = 'danger'
    b.addEventListener('click', (e) => {
      e.stopPropagation()
      closeAllMenus()
      onClick()
    })
    return b
  }

  function findOrderIndex(id) {
    const normalized = id.startsWith('#') ? id : `#${id.replace(/^#/, '')}`
    return window.__mockDB.orders.findIndex((o) => o.id === normalized)
  }

  function setStatus(id, status) {
    const idx = findOrderIndex(id)
    if (idx < 0) return
    window.__mockDB.orders[idx] = { ...window.__mockDB.orders[idx], status }
    renderOrders()
    renderStats()
  }

  function deleteOrder(id) {
    const idx = findOrderIndex(id)
    if (idx < 0) return
    window.__mockDB.orders.splice(idx, 1)
    renderOrders()
    renderStats()
  }

  function openModal() {
    modal.hidden = false
    modal.setAttribute('aria-hidden', 'false')
    form.reset()
    const input = form.querySelector('input[name="customer"]')
    if (input) input.focus()
  }

  function closeModal() {
    modal.hidden = true
    modal.setAttribute('aria-hidden', 'true')
  }

  newOrderBtn.addEventListener('click', openModal)

  modal.querySelectorAll('[data-close]').forEach((el) => {
    el.addEventListener('click', closeModal)
  })

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const data = new FormData(form)
    const customer = String(data.get('customer') || '').trim()
    const amount = Number(data.get('amount') || 0)
    const status = String(data.get('status') || '待处理')
    if (!customer || !amount) return

    const id = `#${String(window.__mockDB.nextId).padStart(3, '0')}`
    window.__mockDB.nextId++
    window.__mockDB.orders.unshift({
      id,
      customer,
      amount,
      status,
      date: formatDate(new Date()),
    })
    closeModal()
    renderOrders()
    renderStats()
  })

  filterSelect.addEventListener('change', renderOrders)

  document.addEventListener('click', closeAllMenus)

  $$('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.section
      if (!target) return
      $$('.nav-item').forEach((b) => b.classList.toggle('active', b === btn))
      $$('.section').forEach((s) => s.classList.toggle('active', s.id === `section-${target}`))
      if (target === 'stats') renderStats()
    })
  })

  function renderStats() {
    const orders = window.__mockDB.orders
    const total = orders.length
    const amount = orders.reduce((sum, o) => sum + o.amount, 0)
    const counts = orders.reduce(
      (acc, o) => {
        if (o.status === '已完成') acc.completed++
        else if (o.status === '待处理') acc.pending++
        else if (o.status === '已取消') acc.cancelled++
        return acc
      },
      { completed: 0, pending: 0, cancelled: 0 },
    )

    $('#stat-total-count').textContent = String(total)
    $('#stat-total-amount').textContent = `¥${amount.toLocaleString('zh-CN')}`
    $('#stat-completed-count').textContent = String(counts.completed)
    $('#stat-pending-count').textContent = String(counts.pending)
    $('#stat-cancelled-count').textContent = String(counts.cancelled)
  }

  renderOrders()
  renderStats()
})()
