import { useEffect } from 'react'
import { useApp } from './data/store'
import { go, TABS, useRoute } from './lib/router'
import { Toast } from './components/ui'
import Icon from './components/Icon'
import SignIn from './screens/SignIn'
import Home from './screens/Home'
import Customers from './screens/Customers'
import Customer from './screens/Customer'
import Visit from './screens/Visit'
import Order from './screens/Order'
import Collect from './screens/Collect'
import Route, { RouteShops, todayNumber } from './screens/Route'
import Day from './screens/Day'
import Account from './screens/Account'
import { SchemeDetail, SchemeList } from './screens/Schemes'
import { Purchases, Receipts } from './screens/Lists'

const TAB_VIEW = {
  home: ['Home', 'home'], customers: ['Customers', 'shops'], schemes: ['Schemes', 'gift'], purchases: ['Purchases', 'cart'], receipts: ['Receipts', 'receipt'],
}
function Screen({ route }) {
  const [area, id, action] = route
  if (area === 'customers' && id === 'filter') return <Customers key={action} startFilter={action} />
  if (area === 'customers' && action === 'visit') return <Visit key={id} id={id} />
  if (area === 'customers' && action === 'order') return <Order key={id} id={id} />
  if (area === 'customers' && action === 'collect') return <Collect key={id} id={id} />
  if (area === 'customers' && id) return <Customer id={id} />
  if (area === 'customers') return <Customers />
  if (area === 'pick') return <Customers key={id} pickFor={id} />
  if (area === 'schemes') return id ? <SchemeDetail id={id} /> : <SchemeList />
  if (area === 'purchases') return <Purchases />
  if (area === 'receipts') return <Receipts />
  if (area === 'route') { const day = Number(id ?? todayNumber()); return action === 'add' ? <RouteShops weekday={day} /> : <Route weekday={day} /> }
  if (area === 'day') return <Day />
  if (area === 'account') return <Account />
  return <Home />
}
export default function App() {
  const state = useApp()
  const route = useRoute()
  const [area = 'home', id] = route
  useEffect(() => { document.querySelector('.body')?.scrollTo(0, 0) }, [area, id])
  if (!state.ready) return null
  if (!state.mode) return <SignIn />
  const onTab = TABS.includes(area) && (!id || id === 'filter')
  return (
    <div className="app">
      {state.signedOut && <p className="notice" role="alert" style={{ paddingTop: 'calc(8px + var(--safe-t))' }}>Your sign-in has ended. Your work is safe here.<button type="button" onClick={() => go('account')}>Account</button></p>}
      {state.mode === 'sample' && area === 'home' && <p className="notice" style={{ paddingTop: 'calc(8px + var(--safe-t))' }}>Sample data. Nothing is sent to the ERP.<button type="button" onClick={() => go('account')}>Change</button></p>}
      <Screen route={route} />
      {onTab && (
        <nav className="tabs" aria-label="Main">{TABS.map((tab) => (
          <button key={tab} type="button" className={`tab ${area === tab ? 'is-on' : ''}`} aria-current={area === tab ? 'page' : undefined} onClick={() => go(tab)}><Icon name={TAB_VIEW[tab][1]} />{TAB_VIEW[tab][0]}</button>
        ))}</nav>
      )}
      <Toast />
    </div>
  )
}
