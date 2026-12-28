// @ts-check
import { Intersection } from '../../prototypes/Intersection.js'

/* global customElements */

/**
 * LoadTemplateTag
 * Throw content inside a <template></template> tag into this component and it will load the template content on intersection
 * This is not going to load of customElements.define, make sure to only use components which are else in the light dom by wc-config detectable
 *
 * @export
 * @example {
    <m-load-template-tag>
      <template>
        ...
      </template>
    </m-load-template-tag>
 * }
 * @class LoadTemplateTag
 * @type {CustomElementConstructor}
 */
export default class LoadTemplateTag extends Intersection() {
  constructor (options = {}, ...args) {
    super(Object.assign(options, { mode: 'false', intersectionObserverInit: {} }), ...args)

    this.connectedTimestamp = 0
    this.loadPromise = new Promise((resolve, reject) => {
      this.resolve = resolve
      this.reject = reject
    })
  }

  connectedCallback () {
    this.connectedTimestamp = Date.now()
    if (this.shouldRenderCSS()) this.renderCSS()
    if (!this.intersecting) {
      this.intersecting = this.shouldRenderHTML()
        ? this.renderHTML
        : () => console.warn(
            'No required template tag found within this component: ',
            this
          )
    }
    if (this.isInRootView()) {
      this.intersecting()
    } else {
      super.connectedCallback()
    }
  }

  /**
   * rect inside the root (or the viewport) plus the vertical rootMargin of the observer
   * hidden tags (display: none, e.g. in a closed dialog) have no client rects and count as not in view
   *
   * @return {boolean}
   */
  isInRootView () {
    if (!this.getClientRects().length) return false
    const init = this.intersectionObserverInitUsed || {}
    // @ts-ignore
    const root = init.root instanceof Element ? init.root : null
    const view = root ? root.getBoundingClientRect() : { top: 0, bottom: self.innerHeight, height: self.innerHeight }
    const [top, , bottom = top] = String(init.rootMargin || '0px').trim().split(/\s+/).map(value => value.endsWith('%') ? view.height * parseFloat(value) / 100 : parseFloat(value) || 0)
    const rect = this.getBoundingClientRect()
    return rect.bottom >= view.top - top && rect.top <= view.bottom + bottom
  }

  intersectionCallback (entries, observer) {
    if (
      (this.isIntersecting = this.areEntriesIntersecting(entries))
    ) {
      // @ts-ignore
      this.intersecting()
      this.intersectionObserveStop()
    }
  }

  /**
   * evaluates if a render is necessary
   *
   * @return {boolean}
   */
  shouldRenderCSS () {
    return !this.hasAttribute('no-css') && !this.root.querySelector(
      `${this.cssSelector} > style[_css]`
    )
  }

  /**
   * evaluates if a render is necessary
   *
   * @return {boolean}
   */
  shouldRenderHTML () {
    return this.template
  }

  /**
   * renders the a-Iframe css
   *
   * @return {void}
   */
  renderCSS () {
    this.css = /* css */ `
      /* hide component stuff before it is rendered to avoid the blitz (flashing white) */
      :not(:defined) {
        display: none;
      }
      :host {
        display: block !important;
      }
    `
  }

  /**
   * renders the html
   *
   * @return {void} final render function with a default of 200ms timeout
   */
  renderHTML () {
    if (!this.template) return
    const parentNode = this.parentNode
    const templateContent = this.template.content
    const notDefined = Array.from(templateContent.querySelectorAll(':not(:defined)')).filter(node => !customElements.get(node.tagName.toLowerCase()))
    this.template.remove()
    self.requestAnimationFrame(timeStamp => {
      let templateContentElement = null
      // keep a placeholder with same style attribute (height) until next scroll event, which gives enough time for the templateContent to render
      if (this.hasAttribute('style') && this.getAttribute('style').includes('height')) {
        this.after(templateContent)
        if ((templateContentElement = this.nextElementSibling)) {
          let counter = 0
          const removeThisFunc = () => setTimeout(() => {
            counter++
            if (counter > 9 || this.nextElementSibling.offsetHeight) {
              this.remove()
              if (counter > 9) console.warn('The loaded template tag has no offsetHeight, check the usage of this tag!')
            } else {
              removeThisFunc()
            }
          }, 20)
          removeThisFunc()
        } else {
          this.remove()
        }
      } else {
        const previousElementSibling = this.previousElementSibling
        const parentNode = this.parentNode
        this.replaceWith(templateContent)
        templateContentElement = previousElementSibling ? previousElementSibling.nextElementSibling : parentNode?.children[0]
      }
      if (templateContentElement) {
        templateContentElement.setAttribute('from-load-template-tag', (this.connectedTimestamp + 1000) < Date.now() ? 'lazy' : 'eager')
        if (this.hasAttribute('copy-attributes')) {
          Array.from(this.attributes).forEach(({ name, value }) => {
            if (name === 'copy-attributes' || name === 'copy-class-list') return
            templateContentElement.setAttribute(name, value)
          })
        }
        if (this.hasAttribute('copy-class-list')) Array.from(this.classList).forEach(className => templateContentElement.classList.add(className))
        this.resolve(templateContentElement)
      } else {
        this.reject(templateContentElement)
      }
      if (notDefined?.length) {
        if (document.body.hasAttribute(this.getAttribute('load-custom-elements') || 'load-custom-elements')) {
          parentNode.dispatchEvent(new CustomEvent(this.getAttribute('load-custom-elements') || 'load-custom-elements', {
            detail: {
              nodes: notDefined
            },
            bubbles: true,
            cancelable: true,
            composed: true
          }))
        } else {
          console.error(
            'There are :not(:defined) web components in the template. You must load through wc-config or manually:',
            notDefined,
            this
          )
        }
      }
    })
  }

  get template () {
    return this.root.querySelector('template')
  }
}
