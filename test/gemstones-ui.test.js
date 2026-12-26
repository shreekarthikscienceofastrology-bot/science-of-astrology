const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('non-precious gemstone cards show only the image, name, benefit, and order action', () => {
  const root = path.resolve(__dirname, '..');
  const buttons = Array.from({ length: 11 }, (_, index) => ({
    getAttribute: name => name === 'data-gemstone-index' ? (index === 10 ? 'all' : String(index)) : null,
    addEventListener() {}
  }));
  const container = {
    innerHTML: '',
    additionalHtml: '',
    insertAdjacentHTML(position, html) {
      assert.equal(position, 'beforeend');
      this.additionalHtml += html;
    },
    querySelectorAll(selector) {
      assert.equal(selector, '.non-precious-order-request-btn');
      return buttons;
    }
  };
  const context = vm.createContext({
    document: {
      addEventListener() {},
      getElementById(id) {
        return id === 'non-precious-gemstones-grid' ? container : null;
      }
    },
    console
  });

  for (const file of ['js/gemstones-data.js', 'js/app.js']) {
    vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), context, { filename: file });
  }
  vm.runInContext('initNonPreciousGemstonesSection()', context);

  assert.match(container.innerHTML, /Amethyst/);
  assert.match(container.innerHTML, /A purple quartz variety prized for its rich color\./);
  assert.match(container.innerHTML, /Benefit/);
  assert.match(container.innerHTML, /guide-non-precious-amethyst\.jpg/);
  assert.match(container.innerHTML, /Order Amethyst/);
  assert.doesNotMatch(container.innerHTML, /Photo:|imageLicense|>Non-Precious</);
  assert.match(container.additionalHtml, /Still 1,000\+ Non-Precious Gemstones Available/);
  assert.equal(buttons.length, 11);
});

test('shared app script initializes pages that do not load gemstone data', () => {
  const root = path.resolve(__dirname, '..');
  let domContentLoaded;
  const context = vm.createContext({
    document: {
      addEventListener(eventName, handler) {
        if (eventName === 'DOMContentLoaded') domContentLoaded = handler;
      },
      body: {
        classList: {
          contains() {
            return false;
          },
          add() {}
        }
      },
      getElementById() {
        return null;
      }
    },
    window: {
      addEventListener() {}
    },
    console: {
      warn() {},
      error() {}
    }
  });

  vm.runInContext(fs.readFileSync(path.join(root, 'js', 'app.js'), 'utf8'), context);
  assert.equal(typeof domContentLoaded, 'function');
  assert.doesNotThrow(() => domContentLoaded());
});
