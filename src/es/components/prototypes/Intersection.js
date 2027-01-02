// @ts-check

/* global IntersectionObserver */

import { Shadow } from './Shadow.js'

/**
 * IntersectionObserver is a helper which sets up a new IntersectionObserver in the context of a web component
 * NOTE: IntersectionObserver comes with event queues, which use can be overwritten by intersectionCallback if not needed. A full queue web component would make sense with ES6 Proxies aka. Proxify.js to queue not only events but any attribute and function.
 *
 * @export
 * @function IntersectionObserver
 * @param {Function | *} ChosenClass
 * @attribute {'string'} [intersectionObserverInit=`{
      'root': undefined
      'rootMargin': '200px 0px 200px 0px',
      'threshold': 0
    }`]
 * @requires {
      Shadow: {
        connectedCallback,
        disconnectedCallback,
        parseAttribute
      }
    }
 * @property {
      isObserving,
      intersectionCallback,
      intersectionObserveStart,
      intersectionObserveStop,
      areEntriesIntersecting
    }
 * @return {CustomElementConstructor | *}
 */
export const Intersection = (ChosenClass = Shadow()) => class Intersection extends ChosenClass {
  /**
   * Creates an instance of IntersectionObserver. The constructor will be called for every custom element using this class when initially created.
   *
   * @param {{intersectionObserverInit: IntersectionObserverInit | undefined}} [options = {intersectionObserverInit: undefined}]
   * @param {*} args
   */
  constructor (options = { intersectionObserverInit: undefined }, ...args) {
    super(options, ...args)

    this.isObserving = false
    /**
     * Digest attribute to have IntersectionObservers or not
     * this will trigger this.intersectionCallback and can be extended
     * see => https://developer.mozilla.org/en-US/docs/Web/API/IntersectionObserver/IntersectionObserver Properties
     *
     * @type {IntersectionObserverInit}
     */
    const intersectionObserverInit = this.getAttribute('intersectionObserverInit') ? Intersection.parseAttribute(this.getAttribute('intersectionObserverInit')) : options.intersectionObserverInit
    if (intersectionObserverInit) {
      /** @type {IntersectionObserver | null} */
      let intersectionObserver = null
      /** @return {void} */
      this.intersectionObserveStart = () => {
        if (!this.isObserving) {
          // built on the first start (connectedCallback), not in the constructor: self[self-root-name] may only be set by then
          // rebuilt when this element moved out of the cached root (a disconnected root never reports)
          // @ts-ignore
          if (this.intersectionObserverInitUsed?.root && !Intersection.isComposedAncestor(this.intersectionObserverInitUsed.root, this)) intersectionObserver = null
          if (!intersectionObserver && !(intersectionObserver = this.createIntersectionObserver(intersectionObserverInit))) return
          // @ts-ignore
          intersectionObserver.observe(this)
          this.isObserving = true
        }
      }
      /** @return {void} */
      this.intersectionObserveStop = () => {
        if (this.isObserving) {
          intersectionObserver?.disconnect()
          this.isObserving = false
        }
      }
    } else {
      /** @return {void} */
      this.intersectionObserveStart = () => {}
      /** @return {void} */
      this.intersectionObserveStop = () => {}
      console.warn('IntersectionObserver got not started, due to missing options.intersectionObserverInit. At least supply an empty object to activate the observer with the default settings!')
    }
  }

  /**
   * Builds the IntersectionObserver with the default IntersectionObserverInit props
   * a throw (root no Element, rootMargin no valid syntax) is retried without root, then with the defaults only,
   * else observing would silently never happen
   *
   * @param {IntersectionObserverInit} intersectionObserverInit
   * @return {IntersectionObserver | null}
   */
  createIntersectionObserver (intersectionObserverInit) {
    const selfRoot = this.getAttribute('self-root-name') ? self[this.getAttribute('self-root-name')] : undefined
    const defaults = {
      // a root that does not contain this element can never report it (e.g. a global still pointing at another page's <main>): viewport
      // @ts-ignore
      root: Intersection.isComposedAncestor(selfRoot, this) ? selfRoot : undefined,
      rootMargin: '200px 0px 200px 0px',
      threshold: 0
    }
    const attempts = [
      Object.assign({}, defaults, intersectionObserverInit),
      Object.assign({}, defaults, intersectionObserverInit, { root: undefined }),
      Object.assign({}, defaults, { root: undefined })
    ]
    for (let i = 0; i < attempts.length; i++) {
      try {
        const intersectionObserver = new IntersectionObserver(this.intersectionCallback.bind(this), attempts[i])
        if (i) console.warn(`IntersectionObserver got started with fallback ${i === 1 ? 'root: viewport' : 'defaults'}, the intersectionObserverInit threw:`, attempts[0], this)
        /** @type {IntersectionObserverInit} the init in use, e.g. for a rect check against the same root and rootMargin */
        this.intersectionObserverInitUsed = attempts[i]
        return intersectionObserver
      } catch (error) {
        if (typeof IntersectionObserver === 'undefined') break
      }
    }
    console.warn('IntersectionObserver got not started, due to missing support!', this)
    return null
  }

  /**
   * Lifecycle callback, triggered when node is attached to the dom
   *
   * @return {void}
   */
  connectedCallback () {
    super.connectedCallback()
    this.intersectionObserveStart()
  }

  /**
   * Lifecycle callback, triggered when node is detached from the dom
   *
   * @return {void}
   */
  disconnectedCallback () {
    super.disconnectedCallback()
    this.intersectionObserveStop()
  }

  /**
   * observes intersection with its intersectionObserverInit.root (dom viewport)
   *
   * @param {IntersectionObserverEntry[]} entries
   * @param {IntersectionObserver} observer
   * @return {void}
   */
  intersectionCallback (entries, observer) {}

  /**
   * Checks if some entries are intersecting
   *
   * @param {IntersectionObserverEntry[]} entries
   * @returns {boolean}
   */
  areEntriesIntersecting (entries) {
    return entries && entries.some(entry => entry.isIntersecting)
  }

  /**
   * Node.contains across shadow roots (a root in a parent's shadow dom holds elements of nested shadow doms)
   *
   * @param {*} root
   * @param {Node} node
   * @returns {boolean}
   */
  static isComposedAncestor (root, node) {
    // @ts-ignore
    for (let current = node; current; current = current.parentNode || current.host) if (current === root) return true
    return false
  }
}
