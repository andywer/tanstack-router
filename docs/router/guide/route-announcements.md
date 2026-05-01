---
title: Route Announcements
---

Client-side navigation does not trigger the same browser behavior as a full
page load. After a TanStack Router `<Link>` navigation, screen-reader users may
need explicit feedback that the route changed.

`RouteAnnouncer` provides a small React live-region helper for route-change
feedback. It preserves TanStack Router's `Link` behavior and subscribes to the
router's `onRendered` event so announcements are written after the next route
has rendered.

## Basic usage

Render one announcer in a persistent React route, such as your root route:

```tsx
import {
  Link,
  Outlet,
  RouteAnnouncer,
  createRootRoute,
} from '@tanstack/react-router'

export const Route = createRootRoute({
  component: RootComponent,
})

function RootComponent() {
  return (
    <>
      <RouteAnnouncer />
      <nav>
        <Link to="/">Home</Link>
        <Link to="/posts">Posts</Link>
      </nav>
      <Outlet />
    </>
  )
}
```

The announcer renders a persistent visually hidden live region with
`role="status"`, `aria-live="polite"`, and `aria-atomic="true"`.

By default, it skips the initial page load and announces pathname changes. The
default message uses `document.title` when present and includes the pathname so
consecutive route changes still update the live region when the title is
stable. Hash or search-only changes are ignored unless you opt into them.

## Custom announcement text

Use `getAnnouncement` to derive the message from route state, static route
data, route context, or `document.title`:

```tsx
<RouteAnnouncer
  getAnnouncement={({ router }) => {
    const match = router.state.matches[router.state.matches.length - 1]
    const title = match?.staticData.title ?? document.title

    return `Navigated to ${title}`
  }}
/>
```

For typed static route data, declare the fields used by your routes:

```tsx
declare module '@tanstack/react-router' {
  interface StaticDataRouteOption {
    title?: string
  }
}
```

## Announcing other URL changes

The default behavior only announces pathname changes. To include other rendered
URL changes, provide `shouldAnnounce`:

```tsx
<RouteAnnouncer
  shouldAnnounce={({ event }) => event.hrefChanged}
  getAnnouncement={({ event }) => `Navigated to ${event.toLocation.href}`}
/>
```

## Relationship to custom links

Custom link integrations solve a different problem. For example, React Aria
Components can be wrapped with `createLink` so they keep TanStack Router's
typed navigation, active state, and preloading behavior.

Route announcements do not replace `Link`, and custom links do not provide
route-change feedback by themselves. Use custom links when you need a different
link component, and use `RouteAnnouncer` when the app needs feedback after
client-side navigation.

## Limits

Automated tests can verify that a live region is present and that its DOM text
updates after navigation. They cannot prove the exact announcement experience
in every screen-reader and browser combination. Validate the final experience
with the assistive technologies your app supports.
