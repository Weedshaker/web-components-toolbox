// @ts-check
/** @typedef {ShadowRootMode | 'false'} mode */
/** @typedef {{
  path: string,
  cssSelector?: string,
  namespace?: string|false,
  namespaceFallback?: boolean,
  styleNode?: HTMLStyleElement,
  style?: string,
  appendStyleNode?: boolean,
  error?: string,
  maxWidth?: string,
  importMetaUrl?: string,
  node?: HTMLElement & Shadow & *
  replaces?: {pattern: string, flags: string, replacement: string}[]
}} fetchCSSParams */
/** @typedef {{
  path: string,
  name: string,
  error?: string,
  constructorClass?: CustomElementConstructor
}} fetchModulesParams */

/* global HTMLElement */
/* global document */
/* global self */
/* global fetch */
/* global CustomEvent */
/* global customElements */

/**
 * Shadow is a helper with a few functions for every web component which possibly allows a shadowRoot (atom, organism and molecule)
 *
 * @export
 * @function Shadow
 * @param {CustomElementConstructor} [ChosenHTMLElement = HTMLElement]
 * @attribute {mode} [mode='open'] decide which ShadowRootMode it shall be + 'false' if no shadow is desired
 * @attribute {namespace} namespace all css vars by the string passed here
 * @attribute {namespace-fallback} if the node has this attribute it will make a fallback to the css vars without namespace
 * @property {
    connectedCallback,
    disconnectedCallback,
    Shadow.parseAttribute,
    Shadow.getMode,
    tabindex,
    keepCloneOutsideShadowRoot,
    mode,
    namespace,
    namespaceFallback,
    mobileBreakpoint,
    importMetaUrl,
    hasShadowRoot,
    root,
    cssSelector,
    css,
    _css,
    _cssHidden,
    setCss,
    Shadow.cssHostFallback,
    Shadow.cssNamespaceToVarFunc,
    Shadow.cssNamespaceToVarDec,
    Shadow.cssNamespaceToVar,
    cssMaxWidth,
    cssImportMetaUrl,
    fetchCSS,
    fetchHTML,
    Shadow.cssTextDecorationShortHandFix,
    html,
    Shadow.htmlPurify
    Shadow.isMac,
    Shadow.walksUpDomQueryMatches
  }
 * @return {CustomElementConstructor | *}
 */
export const Shadow = (ChosenHTMLElement = HTMLElement) => class Shadow extends ChosenHTMLElement {
  /**
   * Creates an instance of Shadow. The constructor will be called for every custom element using this class when initially created.
   *
   * @param {{tabindex?: string | 'no-tabindex-style' | 'no-tabindex', keepCloneOutsideShadowRoot?: boolean | undefined, mode?: mode | undefined, namespace?: string | undefined, namespaceFallback?: boolean | undefined, mobileBreakpoint?: string, importMetaUrl?: string | undefined}} [options = {keepCloneOutsideShadowRoot:undefined, mode: undefined, namespace: undefined, namespaceFallback: undefined, mobileBreakpoint: undefined, importMetaUrl: undefined}]
   * @param {*} args
   */
  constructor (options = { tabindex: undefined, keepCloneOutsideShadowRoot: undefined, mode: undefined, namespace: undefined, namespaceFallback: undefined, mobileBreakpoint: undefined, importMetaUrl: undefined }, ...args) {
    // @ts-ignore
    super(...args)

    // keeps a copy of all content outside the shadowRoot for future cloning
    if (options.keepCloneOutsideShadowRoot) this.setAttribute('keep-clone-outside-shadow-root', '')
    /** @type {boolean} */
    this.keepCloneOutsideShadowRoot = this.hasAttribute('keep-clone-outside-shadow-root')
    /**
     * Digest attribute to have shadow or not
     * open, closed or false (no shadow) Note: open or closed only differs by exposing shadowRoot, which could be worked around anyways.
     * IMPORTANT: If you use mode = 'closed' this.shadowRoot will not be exposed and for this reason this.root, this.html and this.css is not going to work
     *
     * @type {mode}
     */
    this.mode = Shadow.getMode(typeof options.mode === 'string' ? options.mode : this.getAttribute('mode'))
    if (this.hasShadowRoot) {
      // @ts-ignore
      const shadowRoot = this.attachShadow({ mode: this.mode })
      const appendedNodes = []
      Array.from(this.children).forEach(node => {
        if (!node.getAttribute('slot')) {
          shadowRoot.appendChild(node)
          appendedNodes.push(node)
        }
      })
      if (this.keepCloneOutsideShadowRoot) appendedNodes.forEach(node => this.appendChild(node.cloneNode(true)))
      if (options.tabindex !== 'no-tabindex-style' && !this.hasAttribute('no-tabindex-style')) {
        // outline and tabindex
        const tabindex = options.tabindex || '0'
        if (options.tabindex !== 'no-tabindex' && !this.hasAttribute('no-tabindex')) this.setAttribute('tabindex', tabindex)
        /** @type {HTMLStyleElement} */
        this._cssTabindex = document.createElement('style')
        this._cssTabindex.setAttribute('_cssTabindex', '')
        this._cssTabindex.setAttribute('protected', 'true') // this will avoid deletion by html=''
        this.root.appendChild(this._cssTabindex)
        // when no-tabindex, the second query still does the outlines for children
        this.setCss(/* css */`
          :host([tabindex="${tabindex}"]:focus-visible), :host :where(*[tabindex], a, button, select):focus-visible {
            border-radius: var(--border-radius-focus-visible, var(--border-radius, 0.125em));
            outline-color: var(--outline-color-focus-visible, var(--outline-color, var(--color-secondary, var(--color, transparent))));
            outline-style: var(--outline-style-focus-visible, var(--outline-style, solid));
            outline-width: var(--outline-width-focus-visible, var(--outline-width, 2px));
            outline-offset: var(--outline-offset-focus-visible, var(--outline-offset, 2px));
            z-index: var(--z-index-focus-visible, var(--z-index, 100));
          }
        `, undefined, undefined, undefined, this._cssTabindex)
      }
    }
    if (typeof options.namespace === 'string') this.setAttribute('namespace', options.namespace)
    /** @type {string} */
    this.namespace = this.getAttribute('namespace') || ''
    if (options.namespaceFallback) this.setAttribute('namespace-fallback', '')
    /** @type {boolean} */
    this.namespaceFallback = this.hasAttribute('namespace-fallback')
    if (typeof options.mobileBreakpoint === 'string') this.setAttribute('mobile-breakpoint', options.mobileBreakpoint)
    /** @type {string} */
    this.importMetaUrl = (options.importMetaUrl || import.meta.url).replace(/(.*\/)(.*)$/, '$1')
  }

  /**
   * Lifecycle callback, triggered when node is attached to the dom
   * must be here as a placeholder
   *
   * @return {void}
   */
  connectedCallback () {}

  /**
   * Lifecycle callback, triggered when node is detached from the dom
   * must be here as a placeholder
   *
   * @return {void}
   */
  disconnectedCallback () {}

  /**
   * Helper function to parse object strings within attributes
   * return object if JSON parsable or null
   *
   * @static
   * @param {string} attribute
   * @return {{} | null}
   */
  static parseAttribute (attribute) {
    if (!attribute || typeof attribute !== 'string') return null
    try {
      return JSON.parse(attribute.replace(/'/g, '"')) || null
    } catch (e) {
      return null
    }
  }

  /**
   * returns a mode from a string and falls back to 'open'
   *
   * @static
   * @param {string | null} mode
   * @return {mode}
   */
  static getMode (mode) {
    return mode === 'closed' || mode === 'open' || mode === 'false' ? mode : 'open'
  }

  /**
   * check if we operate with a shadow
   *
   * @readonly
   * @return {boolean}
   */
  get hasShadowRoot () {
    return this.mode === 'closed' || this.mode === 'open'
  }

  /**
   * html nodes have to be placed within the shadowRoot if existent
   * this function helps to find the parent (shadowRoot or this)
   *
   * @readonly
   * @return {ShadowRoot | this}
   */
  get root () {
    return this.shadowRoot || this
  }

  /**
   * selector :host only works when shadow is active, fallback to id then nodeName
   *
   * @readonly
   * @return {string}
   */
  get cssSelector () {
    return this.hasShadowRoot ? ':host' : this.getAttribute('id') ? `#${this.getAttribute('id')}` : this.nodeName
  }

  /**
   * the master css style of this component
   *
   * @return {string}
   */
  get css () {
    return this._css && this._css.textContent
  }

  /**
   * to clear, set empty string otherwise it gets prepended to already set style
   *
   * @param {string} style
   */
  set css (style) {
    this.setCss(style)
  }

  /**
   * setCss is an alternative to the this.css setter and returns a string once done
   *
   * @param {string} style
   * @param {string} [cssSelector = this.cssSelector]
   * @param {string|false} [namespace = this.namespace]
   * @param {boolean} [namespaceFallback = this.namespaceFallback]
   * @param {HTMLStyleElement | *} [styleNode = this._css]
   * @param {boolean} [appendStyleNode = true]
   * @param {string} [maxWidth = this.mobileBreakpoint]
   * @param {HTMLElement & Shadow} [node = this]
   * @param {{pattern: string, flags: string, replacement: string}[]} [replaces = []]
   * @return {string}
   */
  setCss (style, cssSelector = this.cssSelector, namespace = this.namespace, namespaceFallback = this.namespaceFallback, styleNode = this._css, appendStyleNode = true, maxWidth = this.mobileBreakpoint, node = this, replaces = []) {
    if (!styleNode) {
      /** @type {HTMLStyleElement} */
      styleNode = document.createElement('style')
      styleNode.setAttribute('_css', '')
      styleNode.setAttribute('mobile-breakpoint', maxWidth)
      styleNode.setAttribute('protected', 'true') // this will avoid deletion by html=''
      this._css = styleNode
    }
    if (appendStyleNode) node.root.appendChild(styleNode)
    if (!style) {
      return (styleNode.textContent = '')
    } else {
      // !IMPORTANT: Changes which are made below have to be cloned to src/es/components/web-components-toolbox/src/es/components/controllers/fetchCss/FetchCss.js
      style = Shadow.cssMaxWidth(style, maxWidth)
      style = Shadow.cssImportMetaUrl(style, this.importMetaUrl)
      if (cssSelector !== ':host') style = Shadow.cssHostFallback(style, cssSelector)
      if (namespace) {
        if (style.includes('---')) console.error('this.css has illegal dash characters at:', this)
        if (namespaceFallback) {
          style = Shadow.cssNamespaceToVarFunc(style, namespace)
          style = Shadow.cssNamespaceToVarDec(style, namespace)
        } else {
          style = Shadow.cssNamespaceToVar(style, namespace)
        }
      }
      replaces.forEach(replace => (style = style.replace(new RegExp(replace.pattern, replace.flags), replace.replacement)))
      // TODO: Review the safari fix below, if the bug got fixed within safari itself (NOTE: -webkit prefix did not work for text-decoration-thickness). DONE 2021.11.10 | LAST CHECKED 2021.11.10
      // safari text-decoration un-supported shorthand fix
      if (Shadow.isMac && /(\n|\s|{){1}text-decoration:/g.test(style)) style = Shadow.cssTextDecorationShortHandFix(style, node)
      return (styleNode.textContent += style)
    }
  }

  /**
   * namespace and fallback for variable consumptions
   * NOTE: this function has two simple regex which are likely faster in the main dom threat
   *
   * @static
   * @param {string} style
   * @param {string} cssSelector
   * @return {string}
   */
  static cssHostFallback (style, cssSelector) {
    style = style.replace(/:host\s{0,5}\((.*?)\)/g, `${cssSelector}$1 `) // remove :host([...]) selector brackets
    return style.replace(/:host\s{0,5}/g, `${cssSelector} `) // replace :host with cssSelector
  }

  /**
   * namespace and fallback for variable consumptions
   * NOTE: this function has a lot of recursive calls and would be nearly DOUBLE as fast within a webworker (tested)
   * BUT: It produces a flickering (build up) on pictures within a component eg. Wrapper.js and for that is skipped at this stage
   *
   * @static
   * @param {string} style
   * @param {string} namespace
   * @return {string}
   */
  static cssNamespaceToVarFunc (style, namespace) {
    return style.replace(/var\(--([^,)]*)([^;]*)/g, (match, p1, p2) => {
      if (!p2) console.error('this.css cssNamespaceToVarFunc found corrupt css at:', this)
      return `var(--${namespace}${p1},var(--${p1}${p2 ? this.cssNamespaceToVarFunc(p2, namespace).replace(/([^)]*)(.*?)$/, '$1)$2') : '));'}`
    })
  }

  /**
   * namespace and fallback for variable declarations
   * NOTE: this function has a simple regex which is couple ms 5-10% faster in the main dom threat (tested)
   *
   * @static
   * @param {string} style
   * @param {string} namespace
   * @return {string}
   */
  static cssNamespaceToVarDec (style, namespace) {
    return style.replace(/([^(])--([^;]*)/g, `$1--${namespace}$2;--$2`)
  }

  /**
   * namespace for variable declarations and consumptions
   * NOTE: this function has a simple regex which is likely faster in the main dom threat
   *
   * @static
   * @param {string} style
   * @param {string} namespace
   * @return {string}
   */
  static cssNamespaceToVar (style, namespace) {
    return style.replace(/--/g, `--${namespace}`)
  }

  /**
   * maxWidth replaced by media query declaration
   *
   * @static
   * @param {string} style
   * @param {string} maxWidth
   * @return {string}
   */
  // @ts-ignore
  static cssMaxWidth (style, maxWidth) {
    return style.replace(/_max-width_/g, maxWidth)
  }

  /**
   * importMetaUrl replaces _import-meta-url_ with the url from the viewpoint of the module
   * !important, pass option "importMetaUrl: import.meta.url" to Shadow.js in the constructor to have the viewpoint of the Class inheriting Shadow.js
   *
   * @static
   * @param {string} style
   * @param {string} importMetaUrl
   * @return {string}
   */
  // @ts-ignore
  static cssImportMetaUrl (style, importMetaUrl) {
    return style.replace(/_import-meta-url_/g, importMetaUrl)
  }

  /**
   * spread text-decoration shorthand to text-decoration-line, text-decoration-style, text-decoration-color and text-decoration-thickness
   *
   * @static
   * @param {string} style
   * @param {HTMLElement} node
   * @return {string}
   */
  static cssTextDecorationShortHandFix (style, node) {
    return style.replace(/text-decoration:\s*([^;]*);/g, (match, p1) => {
      if (p1.includes('var(--')) p1.match(/var\(--[^,)]*/g).some(variable => (p1 = self.getComputedStyle(node).getPropertyValue(variable.replace('var(', ''))) !== '')
      return `${p1.split(' ').filter(prop => /\w/g.test(prop)).reduce((acc, prop, i) => {
        switch (i) {
          case 0:
            return `${acc}text-decoration-line: ${prop};`
          case 1:
            return `${acc}text-decoration-style: ${prop};`
          case 2:
            return `${acc}text-decoration-color: ${prop};`
          case 3:
            return `${acc}text-decoration-thickness: ${prop};`
          default:
            return acc
        }
      }, `${match}/* Safari fix of text-decoration shorthand bug which only supports the first two arguments. */`)}/* end of fix. More Infos at: src/es/components/web-components-cms-template/src/es/components/prototypes/Shadow.js */`
    }) // find text-decoration: and spread the arguments to line, style, color and thickness
  }

  /**
   * check if is Mac device
   *
   * @static
   * @readonly
   * @return {boolean}
   */
  static get isMac () {
    // @ts-ignore
    return self._userAgentIncludesMac ?? (self._userAgentIncludesMac = navigator.userAgent.includes('Mac'))
  }

  /**
   * fetches any css and applies namespace, etc.
   *
   * @param {fetchCSSParams[]} fetchCSSParams
   * @param {boolean} [hide = true]
   * @param {boolean} [useController = true]
   * @return {Promise<fetchCSSParams[]>}
   */
  fetchCSS (fetchCSSParams, hide = true, useController = true) {
    if (hide) this.hidden = true
    if (!Array.isArray(fetchCSSParams)) fetchCSSParams = [fetchCSSParams]
    if (this.isConnected && useController && document.body.hasAttribute(this.getAttribute('fetch-css') || 'fetch-css')) {
      // use: /src/es/components/controllers/fetchCss/FetchCss.js instead of fetching here, to use the cache from within the controller
      return new Promise(
        /**
         * setup Promise function
         *
         * @param {(fetchCSSParams: fetchCSSParams[]) => fetchCSSParams[] | any} resolve
         * @return {boolean}
         */
        resolve => this.dispatchEvent(new CustomEvent(this.getAttribute('fetch-css') || 'fetch-css', {
          /** @type {import("../controllers/fetchCss/FetchCss.js").fetchCssEventDetail} */
          detail: {
            fetchCSSParams,
            resolve,
            node: this
          },
          bubbles: true,
          cancelable: true,
          composed: true
        }))
      ).then(
        /**
         * the controller resolving fetch-css will return with its fetchCSS results
         *
         * @param {fetchCSSParams[]} resultFetchCSSParams
         * @return {fetchCSSParams[]}
         */
        resultFetchCSSParams => {
          if (hide) this.hidden = false
          return resultFetchCSSParams
        }
      )
    } else {
      return Promise.all(fetchCSSParams.map(
        /**
         * fetch each fetchCSSParam.path and return the promise
         *
         * @param {fetchCSSParams} fetchCSSParam
         * @return {Promise<fetchCSSParams>}
         */
        fetchCSSParam => (fetch(fetchCSSParam.path).then(
          /**
           * return the fetchCSSParam with the response.text or an Error
           *
           * @param {Response} response
           * @return {Promise<[fetchCSSParams, string]>}
           */
          response => {
            if (response.status >= 200 && response.status <= 299) return Promise.all([Promise.resolve(fetchCSSParam), response.text()])
            throw new Error(response.statusText)
          }
        )).then(
          /**
             * Resolve both promises and return it into one
             *
             * @param {[fetchCSSParams, string]} fetchCSSParam, style
             * @return {fetchCSSParams}
             */
          ([fetchCSSParam, style]) => ({ ...fetchCSSParam, style })
        ).catch(
          /**
             * Return the fetchCSSParams with the attached error
             *
             * @param {string} error
             * @return {fetchCSSParams}
             */
          error => {
            if (hide) this.hidden = false
            error = `${fetchCSSParam.path} ${error}!!!`
            // @ts-ignore
            return { ...fetchCSSParam, error: (this.html = console.error(error, this) || `<code style="color: red;">${error}</code>`) }
          }
        )
      )).then(
        /**
         * Process each fetchCSSParam, make a styleNode if needed and return them with the result of setStyle
         *
         * @param {fetchCSSParams[]} fetchCSSParams
         * @return {fetchCSSParams[]}
         */
        fetchCSSParams => {
          const result = fetchCSSParams.map(
            /**
             * @param {fetchCSSParams} path, cssSelector, namespace, namespaceFallback, styleNode, appendStyleNode, style, error
             * @return {fetchCSSParams}
             */
            ({ path, cssSelector, namespace, namespaceFallback, styleNode, style, appendStyleNode = true, error, maxWidth = this.mobileBreakpoint, node = this, replaces = [] }, i) => {
              if (error) return fetchCSSParams[i]
              // !IMPORTANT: Changes which are made below have to be cloned to src/es/components/web-components-toolbox/src/es/components/controllers/fetchCss/FetchCss.js
              // create a new style node if none is supplied
              if (!styleNode) {
                /** @type {HTMLStyleElement} */
                styleNode = document.createElement('style')
                styleNode.setAttribute('_css', path)
                styleNode.setAttribute('mobile-breakpoint', maxWidth)
                styleNode.setAttribute('protected', 'true') // this will avoid deletion by html=''
                if (this.root.querySelector(this.cssSelector + ` > [_css="${path}"]`)) console.warn(`${path} got imported more than once!!!`, node)
              }
              if (appendStyleNode) node.root.appendChild(styleNode) // append the style tag in order to which promise.all resolves
              // @ts-ignore
              return { ...fetchCSSParams[i], styleNode, appendStyleNode, node, style: this.setCss(style, cssSelector, namespace, namespaceFallback, styleNode, appendStyleNode, maxWidth, node, replaces) }
            }
          )
          if (hide) this.hidden = false
          return result
        }
      ).catch(error => error)
    }
  }

  /**
   * fetches the html
   * at consumer do "eval('`' + html[0] + '`')" to set the variables in the literal string
   *
   * @param {string[]} paths
   * @param {boolean} [hide = false]
   * @param {boolean} [useController = true]
   * @return {Promise<string[]>}
   */
  fetchHTML (paths, hide = false, useController = true) {
    if (hide) this.hidden = true
    if (!Array.isArray(paths)) paths = [paths]
    if (this.isConnected && useController && document.body.hasAttribute(this.getAttribute('fetch-html') || 'fetch-html')) {
      // use: /src/es/components/controllers/fetchHtml/FetchHtml.js instead of fetching here, to use the cache from within the controller
      return new Promise(
        /**
         * setup Promise function
         *
         * @param {any} resolve
         * @return {boolean}
         */
        resolve => this.dispatchEvent(new CustomEvent(this.getAttribute('fetch-html') || 'fetch-html', {
          /** @type {import("../controllers/fetchHtml/FetchHtml.js").fetchHtmlEventDetail} */
          detail: {
            paths,
            resolve,
            node: this
          },
          bubbles: true,
          cancelable: true,
          composed: true
        }))
      ).then(
        /**
         * the controller resolving fetch-html will return with its fetchHtml results
         *
         * @param {string[]} htmls
         * @return {string[]}
         */
        htmls => {
          if (hide) this.hidden = false
          return htmls
        }
      )
    } else {
      return Promise.all(paths.map(
        /**
         * fetch each fetchHTMLParam.paths and return the promise
         *
         * @param {string} path
         * @return {Promise<string | {path, error}>}
         */
        path => (fetch(path).then(
          /**
           * return the paths with the response.text or an Error
           *
           * @param {Response} response
           * @return {Promise<string>}
           */
          response => {
            if (response.status >= 200 && response.status <= 299) return response.text()
            throw new Error(response.statusText)
          }
        )).catch(
          /**
           * Return the paths with the attached error
           *
           * @param {string} error
           * @return {{path, error}}
           */
          error => {
            if (hide) this.hidden = false
            error = `${path} ${error}!!!`
            // @ts-ignore
            return { path, error: (this.html = console.error(error, this) || `<code style="color: red;">${error}</code>`) }
          }
        )
      )).then(
        /**
         * Process each paths
         *
         * @param {any} htmls
         * @return {string[]}
         */
        htmls => {
          if (hide) this.hidden = false
          // @ts-ignore
          return htmls.map(
            /**
             * @param {string | {path, error}} html
             * @return {string | {path, error}}
             */
            html => {
              // @ts-ignore
              if (html.error) return html.error
              return html
            }
          )
        }
      ).catch(error => error)
    }
  }

  /**
   * fetches the modules and defines the custom elements
   *
   * @param {fetchModulesParams[]} fetchModulesParams
   * @param {boolean} [hide = false]
   * @param {boolean} [useController = true]
   * @param {boolean} [defineImmediately = false]
   * @return {Promise<fetchModulesParams[]>}
   */
  fetchModules (fetchModulesParams, hide = false, useController = true, defineImmediately = false) {
    if (hide) this.hidden = true
    if (!Array.isArray(fetchModulesParams)) fetchModulesParams = [fetchModulesParams]
    if (this.isConnected && useController && document.body.hasAttribute(this.getAttribute('fetch-modules') || 'fetch-modules')) {
      // use: /src/es/components/controllers/fetchHtml/FetchHtml.js instead of fetching here, to use the cache from within the controller
      return new Promise(
        /**
         * setup Promise function
         *
         * @param {any} resolve
         * @return {boolean}
         */
        resolve => this.dispatchEvent(new CustomEvent(this.getAttribute('fetch-modules') || 'fetch-modules', {
          /** @type {import("../controllers/fetchModules/FetchModules.js").fetchModulesEventDetail} */
          detail: {
            fetchModulesParams,
            defineImmediately,
            resolve,
            node: this
          },
          bubbles: true,
          cancelable: true,
          composed: true
        }))
      ).then(
        /**
         * the controller resolving fetch-modules will return with its fetchHtml results
         *
         * @param {fetchModulesParams[]} resultFetchModulesParams
         * @return {fetchModulesParams[]}
         */
        resultFetchModulesParams => {
          if (hide) this.hidden = false
          return resultFetchModulesParams
        }
      )
    } else {
      /**
       * customElements define
       *
       * @param {any} module
       * @param {fetchModulesParams} fetchModulesParam
       * @return {fetchModulesParams}
       */
      const define = (module, fetchModulesParam) => {
        let constructorClass = module.default || module
        if (typeof constructorClass === 'object') constructorClass = constructorClass[Object.keys(constructorClass)[0]]()
        if (!customElements.get(fetchModulesParam.name)) customElements.define(fetchModulesParam.name, constructorClass)
        fetchModulesParam.constructorClass = constructorClass
        return fetchModulesParam
      }
      return Promise.all(fetchModulesParams.map(
        /**
         * fetch each fetchHTMLParam.paths and return the promise
         *
         * @param {fetchModulesParams} fetchModulesParam
         * @return {Promise<fetchModulesParams>}
         */
        fetchModulesParam => import(fetchModulesParam.path).then(module => defineImmediately
          ? define(module, fetchModulesParam)
          : Object.assign(fetchModulesParam, { constructorClass: module })).catch(
          /**
           * Return the paths with the attached error
           *
           * @param {string} error
           * @return {fetchModulesParams}
           */
          error => {
            if (hide) this.hidden = false
            error = `${fetchModulesParam.path} ${error}!!!`
            // @ts-ignore
            return { ...fetchModulesParam, error: (this.html = console.error(error, this) || `<code style="color: red;">${error}</code>`) }
          }
        )
      )).then(
        /**
         * Unhide
         *
         * @param {fetchModulesParams[]} fetchModulesParams
         * @return {fetchModulesParams[]}
         */
        fetchModulesParams => {
          if (!defineImmediately) fetchModulesParams.forEach(fetchModulesParam => define(fetchModulesParam.constructorClass, fetchModulesParam))
          if (hide) this.hidden = false
          // @ts-ignore
          return fetchModulesParams
        }
      ).catch(error => error)
    }
  }

  /**
   * returns innerHTML STRING of shadow else this
   *
   * @return {string | HTMLCollection | HTMLElement[]| ChildNode[] | HTMLElement | NodeList}
   */
  get html () {
    return this.root.innerHTML
  }

  /**
   * set innerHTML of shadow else this
   *
   * @param {string | HTMLCollection | HTMLElement[]| ChildNode[] | HTMLElement | NodeList} innerHTML
   */
  set html (innerHTML) {
    if (typeof innerHTML === 'string') {
      if (!innerHTML) {
        // save all protected
        innerHTML = this.root.querySelectorAll('[protected=true]')
        // clear all childNodes but keep protected
        this.root.innerHTML = ''
      } else {
        /**
         * this div is used to render string to childNodes and avoids:
         * "this.root.innerHTML = this.root.innerHTML + innerHTML"
         * the above would re-initiate (newly construct) already set childNodes, which is bad for performance but also destroys references
         *
         * @type {HTMLElement}
         */
        const div = document.createElement('div')
        div.innerHTML = Shadow.htmlPurify(innerHTML)
        innerHTML = div.childNodes
      }
    }
    // @ts-ignore
    if (innerHTML.length === undefined) innerHTML = [innerHTML]
    // @ts-ignore
    Array.from(innerHTML).forEach(
      node => {
        // @ts-ignore
        if (node && !this.root.contains(node)) this.root.appendChild(node)
      })
  }

  /**
   * Avoid XSS attacks by sanitizing the html according to: https://developer.mozilla.org/en-US/docs/Web/Security/Attacks/XSS
   * and the target list: https://github.com/cure53/DOMPurify/blob/27e8496bcd689a16acc7d0bf7c88b933efad569a/demos/hooks-mentaljs-demo.html#L20
   * plus: https://stackoverflow.com/questions/6976053/xss-which-html-tags-and-attributes-can-trigger-javascript-events
   * stackoverflow citation and conclusion: "I didn't knew about those new attributes. I checked, and it seems that the only attributes that start with on are all Javascript event triggers. I will probably just remove all that match that pattern."
   * NOTE: script tags are already automatically escaped by modern browsers, so we only target <image, <img starting tags and "javascript:"
   *
   * @static
   * @param {string} html
   * @param {boolean} [force=false]
   * @return {string}
   */
  static htmlPurify (html, force = false) {
    // Do not purify the html, if there is already a TrustedTypePolicy, typically found in th environment: https://developer.mozilla.org/en-US/docs/Web/API/TrustedTypePolicyFactory
    // @ts-ignore
    if (!force && self.trustedTypes?.defaultPolicy) {
      return html
    }
    // first sanitize tags eg.: <img src="xyz" onload=alert('XSS')>, <img src="xyz" onmouseover=alert('XSS')>, <image/src/onerror=alert('XSS')>, etc.
    // second sanitize tags eg.: <a href="javascript:alert(document.location);">XSS</a>, <form action="javascript:alert(document.location);"><input type="submit" /></form>, etc.
    // complex look ahead: (?:=[\t\n\f\r ]*(?:"[^"]*"|'[^']*')|=(?![\t\n\f\r ]*["'])|[^>=])* to fix what a selector like [^>]* would not catch: <img src='x>yz' onerror=alert('XSS')>
    return html.replace(/<[a-zA-Z][a-zA-Z0-9._-]*(?=(?:=[\t\n\f\r ]*(?:"[^"]*"|'[^']*')|=(?![\t\n\f\r ]*["'])|[^>=])*(?:(\bon[a-z]{2,}|\bsrcdoc)\s*=|(?:href|src|action|formaction|poster|data|xlink:href|values|to|from|by)\s*=\s*["']?([^"'<>]*)(?::|&colon;?|&#(?:x0*3a|0*58);?)))(?:=[\t\n\f\r ]*(?:"[^"]*"|'[^']*')|=(?![\t\n\f\r ]*["'])|[^>=])*>/gi, (match, captureAttributeName, captureAttributeValue) => {
        // the regex above does select only <node... elements. then looks for:
        // 1. any attribute name starting with "on" + two alphabetic characters eg. "oner"
        // 2. any attribute name called href, src, action, formaction, poster or data with a value containing colon ":", these are the known possible javascript as attribute value execution sinks (not value is going to be html parsed and entities like &#115; = "s" or &Tab; = "" need to be accounted for)
        // remove all 1. on... attribute containing nodes
        if (captureAttributeName) return ''
        if (captureAttributeValue !== undefined) {
          const cleanedMatch = match.replace(/[\u0000-\u0020]/g, '')
          // remove all 2. by testing all attribute values for javascript, vbscript, data and any decimal and hexadecimal html entity
          if (/(javascript|vbscript|data|&(?:#[0-9]{1,7}|#x[0-9a-f]{1,6}))([^"'<>]*)(?::|&colon;?|&#(?:x0*3a|0*58);?)/i.test(cleanedMatch)) return ''
          // remove all 2. by testing for strings javascript, vbscript and data obfuscated with named html entities eg.: &tab; <a href="j&Tab;avascript:alert(1)"> , j&notanentity;avascript: , etc.
          if (/(?:(?:j(&[A-Za-z][A-Za-z0-9]{1,31};?)*a(&[A-Za-z][A-Za-z0-9]{1,31};?)*v(&[A-Za-z][A-Za-z0-9]{1,31};?)*a.*|v(&[A-Za-z][A-Za-z0-9]{1,31};?)*b(&[A-Za-z][A-Za-z0-9]{1,31};?)*)s(&[A-Za-z][A-Za-z0-9]{1,31};?)*c(&[A-Za-z][A-Za-z0-9]{1,31};?)*r(&[A-Za-z][A-Za-z0-9]{1,31};?)*i(&[A-Za-z][A-Za-z0-9]{1,31};?)*p(&[A-Za-z][A-Za-z0-9]{1,31};?)*t|d(&[A-Za-z][A-Za-z0-9]{1,31};?)*a(&[A-Za-z][A-Za-z0-9]{1,31};?)*t(&[A-Za-z][A-Za-z0-9]{1,31};?)*a(&[A-Za-z][A-Za-z0-9]{1,31};?)*)([^"'<>]*)(?::|&colon;?|&#(?:x0*3a|0*58);?)/i.test(cleanedMatch)) return ''
        }
        return match
      }) // eslint-disable-line
  }

  // display trumps hidden property, which we resolve here as well as we allow an animation on show
  set hidden (value) {
    if (!this._cssHidden) {
      /** @type {HTMLStyleElement} */
      this._cssHidden = document.createElement('style')
      this._cssHidden.setAttribute('_cssHidden', '')
      this._cssHidden.setAttribute('protected', 'true') // this will avoid deletion by html=''
      this.root.appendChild(this._cssHidden)
    }
    this._cssHidden.textContent = ''
    value ? this.setAttribute('aria-hidden', 'true') : this.removeAttribute('aria-hidden')
    // the hidden setter is always executed and the a color change issue with browser default styles can't be solved anywhere else than directly here
    const generalFix = /* css */`
      a {
        color: var(--color, inherit);
        text-decoration: var(--text-decoration, inherit);
      }
    `
    this.setCss(value
      ? /* css */`
        ${generalFix}
        :host {
          display: block;
          visibility: hidden !important;
        }
      `
      : /* css */`
        ${generalFix}
        :host, :host > *, :host > * > * {
          animation: var(--show, show .3s ease-out);
        }
        @keyframes show {
          0%{opacity: 0}
          100%{opacity: 1}
        }
      `, undefined, undefined, undefined, this._cssHidden)
    super.hidden = value
  }

  get hidden () {
    return super.hidden
  }

  /**
   * the getter to getMobileBreakpoint
   *
   * @readonly
   * @return {string}
   */
  get mobileBreakpoint () {
    return this.getMobileBreakpoint()
  }

  /**
   * the most common way to figure out the sites break point
   *
   * @param {{constructor: string, tagName: string, namespace: string}} [organism = { constructor: this.constructor.name, tagName: this.tagName }]
   * @return {string}
   */
  getMobileBreakpoint (organism = { constructor: this.constructor.name, tagName: this.tagName, namespace: this.namespace }) {
    return this.hasAttribute('mobile-breakpoint')
      // @ts-ignore
      ? this.getAttribute('mobile-breakpoint')
      // @ts-ignore ignoring self.Environment error
      : self.Environment && typeof self.Environment.mobileBreakpoint === 'function'
        // @ts-ignore ignoring self.Environment error
        ? self.Environment.mobileBreakpoint(organism)
        // @ts-ignore ignoring self.Environment error
        : self.Environment && !!self.Environment.mobileBreakpoint
          // @ts-ignore ignoring self.Environment error
          ? self.Environment.mobileBreakpoint
          : '767px'
  }

  /**
   * matches html element by selector and crosses root (shadowRoot) plus host
   * ends and returns root when stepped up all the way but nothing found
   *
   * @param {HTMLElement | any} el
   * @param {string} selector
   * @param {HTMLElement} [root=document.documentElement]
   * @return {any}
   */
  static walksUpDomQueryMatches (el, selector, root = document.documentElement) {
    if (el.matches(selector)) return el
    while ((el = el.parentNode || el.host || root) && el !== root) { // eslint-disable-line
      if (typeof el.matches === 'function' && el.matches(selector)) return el
    }
    return el
  }

  /**
   * matches all html elements by selector and crosses root (shadowRoot)
   * returns an array with all matching elements
   *
   * @param {HTMLElement | any} el
   * @param {string} selector
   * @return {any[]}
   */
  static walksDownDomQueryMatchesAll (el, selector) {
    const getAllChildren = el => Array.from((el.root || el).querySelectorAll(selector)).concat(Array.from((el.root || el).querySelectorAll('*')).filter(el => el.tagName.includes('-')).reduce((acc, el) => [...acc, ...getAllChildren(el)], []))
    return Array.from(new Set(el.matches(selector) ? [el, ...getAllChildren(el)] : getAllChildren(el)))
  }
}
