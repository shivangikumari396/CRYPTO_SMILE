// Check if we're in a browser environment
const isBrowser = typeof window !== 'undefined';

// Only apply polyfills in non-browser environments
if (!isBrowser) {
  // Basic Node type for our polyfills
  class NodePolyfill {
    nodeType: number;
    constructor(type: number) {
      this.nodeType = type;
    }
  }

  // Basic Element type that extends Node
  class ElementPolyfill extends NodePolyfill {
    tagName: string;
    style: Record<string, any>;
    classList: {
      add: () => void;
      remove: () => void;
      contains: (className: string) => boolean;
      toggle: (className: string) => boolean;
    };

    constructor() {
      super(1); // ELEMENT_NODE = 1
      this.tagName = '';
      this.style = {};
      this.classList = {
        add: () => {},
        remove: () => {},
        contains: () => false,
        toggle: () => false,
      };
    }
  }

  // Create a basic HTMLElement that extends Element
  class HTMLElementPolyfill extends ElementPolyfill {
    constructor() {
      super();
    }
  }

  // Create a basic document implementation
  const documentPolyfill = {
    createElement: () => new HTMLElementPolyfill(),
    createTextNode: () => new NodePolyfill(3), // TEXT_NODE = 3
    createComment: () => new NodePolyfill(8), // COMMENT_NODE = 8
    querySelector: () => null,
    querySelectorAll: () => [],
    getElementsByTagName: () => [],
    getElementById: () => null,
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  // Create a basic window implementation
  const windowPolyfill = {
    document: documentPolyfill,
    addEventListener: () => {},
    removeEventListener: () => {},
  };

  // Apply polyfills globally
  if (typeof global !== 'undefined') {
    // @ts-ignore
    global.window = windowPolyfill;
    // @ts-ignore
    global.document = documentPolyfill;
    // @ts-ignore
    global.HTMLElement = HTMLElementPolyfill;
    // @ts-ignore
    global.Element = ElementPolyfill;
    // @ts-ignore
    global.Node = NodePolyfill;
  }
}

export {}; 