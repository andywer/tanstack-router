import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react'
import {
  Link,
  Outlet,
  RouteAnnouncer,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '../src'
import type { RouterHistory } from '../src'

let history: RouterHistory

beforeEach(() => {
  history = createMemoryHistory({ initialEntries: ['/'] })
})

afterEach(() => {
  history.destroy()
  document.title = ''
  vi.resetAllMocks()
  cleanup()
})

function setup(options?: {
  getAnnouncement?: React.ComponentProps<
    typeof RouteAnnouncer
  >['getAnnouncement']
  shouldAnnounce?: React.ComponentProps<typeof RouteAnnouncer>['shouldAnnounce']
  announceOnLoad?: boolean
}) {
  const rootRoute = createRootRoute({
    component: () => (
      <>
        <RouteAnnouncer
          announceOnLoad={options?.announceOnLoad}
          shouldAnnounce={options?.shouldAnnounce}
          getAnnouncement={options?.getAnnouncement}
        />
        <nav>
          <Link to="/">Home</Link>
          <Link to="/posts">Posts</Link>
        </nav>
        <Outlet />
      </>
    ),
  })

  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    staticData: { title: 'Home' },
    component: () => <h1>Home</h1>,
  })

  const postsRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: '/posts',
    staticData: { title: 'Posts' },
    component: () => <h1 data-testid="route-heading">Posts</h1>,
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, postsRoute]),
    history,
  })

  render(<RouterProvider router={router} />)

  return { router }
}

describe('RouteAnnouncer', () => {
  it('renders a persistent polite live region without announcing the initial load by default', async () => {
    setup()

    await screen.findByRole('heading', { name: 'Home' })

    const liveRegion = screen.getByRole('status')

    expect(liveRegion).toHaveAttribute('aria-live', 'polite')
    expect(liveRegion).toHaveAttribute('aria-atomic', 'true')
    expect(liveRegion).toHaveTextContent('')
  })

  it('announces TanStack Link navigations after the route has rendered', async () => {
    setup({
      getAnnouncement: ({ event }) => {
        const heading = document.querySelector('[data-testid="route-heading"]')
        return `Rendered ${heading?.textContent} at ${event.toLocation.pathname}`
      },
    })

    fireEvent.click(await screen.findByRole('link', { name: 'Posts' }))

    await screen.findByRole('heading', { name: 'Posts' })

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Rendered Posts at /posts',
      ),
    )
  })

  it('allows custom announcement text from route static data', async () => {
    setup({
      getAnnouncement: ({ router }) => {
        const matches = router.state.matches
        const match = matches[matches.length - 1]
        return `Page: ${match?.staticData.title}`
      },
    })

    fireEvent.click(await screen.findByRole('link', { name: 'Posts' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent('Page: Posts'),
    )
  })

  it('updates the default announcement text across paths when document.title is stable', async () => {
    document.title = 'Test App'
    setup()

    fireEvent.click(await screen.findByRole('link', { name: 'Posts' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Navigated to Test App (/posts)',
      ),
    )

    fireEvent.click(await screen.findByRole('link', { name: 'Home' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Navigated to Test App (/)',
      ),
    )
  })

  it('ignores same-path search and hash changes by default', async () => {
    const { router } = setup()

    fireEvent.click(await screen.findByRole('link', { name: 'Posts' }))

    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'Navigated to /posts',
      ),
    )

    await router.navigate({
      to: '/posts',
      search: { q: 'one' } as never,
    })

    await router.navigate({
      to: '/posts',
      hash: 'section',
    })

    expect(screen.getByRole('status')).toHaveTextContent('Navigated to /posts')
  })
})
