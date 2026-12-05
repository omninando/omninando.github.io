// A newly opened work detail starts its own sequence without replaying the page.
export function staggerEntrance(container: HTMLElement | null) {
  container
    ?.querySelectorAll<HTMLElement>('[data-enter]')
    .forEach((block, index) => {
      block.style.setProperty('--enter-step', String(index))
    })
}
