import assert from 'node:assert/strict'
import { test } from 'node:test'
import { digest, javascript, markup, styles } from '../scripts/component-source.ts'
import { component } from '../scripts/fingerprints.ts'

test('renamed helpers match but Swiper configuration and control methods remain significant', () => {
  const source = "function updateGameplay(swiper) { swiper.slideNext() }\nnew Swiper('.rail', { spaceBetween: 16 })"
  const renamed = '// brand\n' + source.replace('updateGameplay', 'updategameplay').replaceAll('swiper', 'instance')
  assert.notEqual(digest(source), digest(renamed))
  assert.equal(javascript(source), javascript(renamed))
  assert.notEqual(javascript(source), javascript(source.replace('16', '8')))
  assert.notEqual(javascript(source), javascript(source.replace('slideNext', 'slidePrev')))
})

test('matching menu trees do not erase different fullscreen and dropdown rules', () => {
  const menu = '<nav class="menu"><a href="#one">One</a></nav>'
  assert.equal(markup(menu).normalized, markup('<!-- brand -->' + menu.replace('menu', 'other')).normalized)
  assert.notEqual(markup(menu).normalized, markup(menu.replace('<a', '<button></button><a')).normalized)
  const css = '.menu { position: fixed; top: 0; transform: translateX(100%); }'
  assert.deepEqual(styles(css), styles(css.replace('menu', 'panel')))
  assert.notDeepEqual(styles(css), styles(css.replace('0;', '72px;')))
  assert.notDeepEqual(styles(css), styles(css.replace('translateX(100%)', 'none')))
})

test('collapsed links retain roles and multiplicity, Privacy imports retain order', () => {
  const link = '<li><a href="privacy-policy.html">Privacy</a></li>'
  const two = markup('<ul>' + link + link.replace('privacy-policy', 'terms') + '</ul>')
  assert.equal(two.normalized, markup('<ul>' + link + '</ul>').normalized)
  assert.deepEqual(two.links, ['privacy', 'terms'])
  const header = '<load ="partials/header.html" />'
  const body = '<load ="partials/privacy.html" />'
  assert.deepEqual(markup(header + body).imports, ['partials/header.html', 'partials/privacy.html'])
  assert.notEqual(markup(header + body).organization, markup(body + header).organization)
})

test('component evidence is deterministic and distinguishes missing, partial and failed inputs', () => {
  const files = new Map([['faq.js', Buffer.from('const faq = true')]])
  const paths = ['faq.js', 'faq.html']
  assert.equal(component(files, ['menu.js']).state, 'unknown')
  assert.equal(component(files, ['menu.js'], true).state, 'absent')
  assert.equal(component(files, paths).state, 'partial')
  files.set('faq.html', Buffer.from('<button>FAQ</button>'))
  const first = component(files, paths)
  assert.equal(first.state, 'present')
  assert.deepEqual(first, component(new Map([...files].reverse()), paths))
  files.set('faq.js', Buffer.from('const ='))
  assert.equal(component(files, paths).state, 'failed')
})
