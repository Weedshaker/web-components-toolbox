// @ts-check
import { Shadow } from '../../prototypes/Shadow.js'

/* global self */

/**
 * MenuIcon is the mobile hamburger menu icon
 * Example at: /src/es/components/pages/Home.html
 * As an atom, this component can not hold further children (those would be quantum)
 *
 * @export
 * @class MenuIcon
 * @type {CustomElementConstructor}
 * @attribute {
 *  {string} [openClass=open]
 *  {string} [barClass=bar]
 *  {string} [transition=0.2s]
 * }
 * @css {
 *  --height [5px]
 *  --width [35px]
 *  --background-color [white]
 *  --transition [0.2s]
 * }
 */
export default class MenuIcon extends Shadow() {
  constructor (options = {}, ...args) {
    super(options, ...args)

    if (!this.hasAttribute('id')) this.setAttribute('id', 'hamburger')
    if (!this.hasAttribute('no-aria')) {
      this.ariaLabelShow = options.ariaLabelShow || this.getAttribute('aria-label-show') || 'show navigation menu'
      this.ariaLabelHide = options.ariaLabelHide || this.getAttribute('aria-label-hide') || 'close navigation menu'
      this.setAttribute('aria-label', this.ariaLabelShow)
      this.setAttribute('aria-expanded', 'false')
      this.setAttribute('role', 'button')
      if (this.getMedia() === 'desktop') {
        this.setAttribute('aria-hidden', 'true')
        this.setAttribute('tabindex', '-1')
      } else if (!this.hasAttribute('tabindex')) {
        this.setAttribute('tabindex', '0')
      }
    }
    this.openClass = this.getAttribute('openClass') ? this.getAttribute('openClass') : 'open'
    this.barClass = this.getAttribute('barClass') ? this.getAttribute('barClass') : 'bar'

    this.clickListener = event => {
      if (!this.hasAttribute('no-click')) this.toggleAnimationClass()
      if (this.getAttribute('click-event-name')) {
        event.preventDefault()
        this.getAttribute('click-event-name').split(',').forEach(eventName => this.dispatchEvent(new CustomEvent(eventName, {
          bubbles: true,
          cancelable: true,
          composed: true
        })))
      }
    }

    // accessibility
    this.enterEventListener = event => {
      if (event.code === 'Enter' && event.composedPath()[0].matches(':focus')) this.click()
    }
  }

  connectedCallback () {
    if (this.shouldRenderCSS()) this.renderCSS()
    if (this.shouldRenderHTML()) this.renderHTML()
    if (!this.hasAttribute('no-click') || this.getAttribute('click-event-name')) this.addEventListener('click', this.clickListener)
    this.addEventListener('keydown', this.enterEventListener)

    this.isCheckout = this.parentElement?.getAttribute('is-checkout') === 'true'
    if (this.isCheckout) this.style.display = 'none'
  }

  disconnectedCallback () {
    if (!this.hasAttribute('no-click')) this.removeEventListener('click', this.clickListener)
    this.removeEventListener('keydown', this.enterEventListener)
  }

  /**
   * evaluates if a render is necessary
   *
   * @return {boolean}
   */
  shouldRenderCSS () {
    return !this.root.querySelector(`${this.cssSelector} > style[_css]`)
  }

  /**
   * evaluates if a render is necessary
   *
   * @return {boolean}
   */
  shouldRenderHTML () {
    return !this.root.querySelector('div')
  }

  /**
   * renders the css
   *
   * @return {void}
   */
  renderCSS () {
    this.css = /* css */`
      :host {
        display: inline-block;
        cursor: pointer;
        transition: var(--transition, 0.2s);
        padding: var(--padding, 0 calc(var(--width, 35px) / 4)) !important;
        margin: var(--margin, 0);
        transition: var(--transition, 0.2s);
        font-size: 14px;
      }
      :host(.${this.openClass}) {
        padding: var(--padding-open, 0 calc(var(--width, 35px) / 4)) !important;
      }
      .${this.barClass}1, .${this.barClass}2, .${this.barClass}3 {
        width: var(--width, 35px);
        height: var(--height, 5px);
        background-color: var(--background-color, white);
        margin: 0;
        transition: var(--transition, all 0.2s ease);
        border-radius: var(--border-radius, 0);
      }
      :host(:hover) .${this.barClass}1, :host(:hover) .${this.barClass}2, :host(:hover) .${this.barClass}3 {
        background-color: var(--background-color-hover, var(--background-color, white));
      }
      .${this.barClass}2 {
        margin: var(--spacing, var(--height, 5px)) 0;
        transition: var(--transition, 0.2s);
      }
      /* Rotate first ${this.barClass} */
      :host(.${this.openClass}) .${this.barClass}1, :host(.${this.openClass}) .${this.barClass}2 {
        transform: var(--one-transform, rotate(-45deg) translateY(calc(var(--height, 5px) * 5.5 / 2)));
      }
      /* Fade out the second ${this.barClass} */
      :host(.${this.openClass}) .${this.barClass}2 {
        opacity: 0;
      }
      /* Rotate last ${this.barClass} */
      :host(.${this.openClass}) .${this.barClass}3 {
        transform: var(--two-transform, rotate(45deg) translateY(calc(var(--height, 5px) * -5.5 / 2)));
      }
      :host([background])::before {
        --size-before: 3em;
        content: "";
        position: absolute;
        display: block;
        height: var(--height-before, var(--size-before));
        width: var(--width-before, var(--size-before));
        background: var(--background-before, var(--color-secondary, red));
        border-radius: var(--border-radius-before, 50%);
        outline: var(--outline-before, none);
        right: var(--right-before, unset);
        left: var(--left-before, calc(0.135 * var(--size-before)));
        top: var(--top-before, calc(-0.325 * var(--size-before)));
        bottom: var(--bottom-before, unset);
        transition: var(--transition-before, background-color 0.3s ease-out)
      }
      :host([background]:hover)::before {
        background: var(--background-before-hover, var(--background-before, var(--color-secondary, red)));
      }
    `
  }

  /**
   * renders the html
   *
   * @return {void}
   */
  renderHTML () {
    this.html = /* html */`
      <div class="${this.barClass}1"></div>
      <div class="${this.barClass}2"></div>
      <div class="${this.barClass}3"></div>
    `
  }

  toggleAnimationClass (command = 'toggle') {
    this.classList[command](this.openClass)
    const isOpen = this.classList.contains(this.openClass)
    this.setAttribute('aria-expanded', isOpen ? 'true' : 'false')
    if (!this.hasAttribute('no-aria') && this.ariaLabelShow && this.ariaLabelHide) {
      this.setAttribute('aria-label', isOpen ? this.ariaLabelHide : this.ariaLabelShow)
    }
  }

  getMedia () {
    return self.matchMedia(`(min-width: calc(${this.mobileBreakpoint} + 1px))`).matches ? 'desktop' : 'mobile'
  }
}
