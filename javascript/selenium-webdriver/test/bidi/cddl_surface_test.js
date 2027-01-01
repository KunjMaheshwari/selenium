// Licensed to the Software Freedom Conservancy (SFC) under one
// or more contributor license agreements.  See the NOTICE file
// distributed with this work for additional information
// regarding copyright ownership.  The SFC licenses this file
// to you under the Apache License, Version 2.0 (the
// "License"); you may not use this file except in compliance
// with the License.  You may obtain a copy of the License at
//
//   http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing,
// software distributed under the License is distributed on an
// "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
// KIND, either express or implied.  See the License for the
// specific language governing permissions and limitations
// under the License.

'use strict'

const assert = require('node:assert')
const { DOMAIN_TOKEN } = require('selenium-webdriver/bidi/domain')
const { ValidationError } = require('selenium-webdriver/bidi/serialization/record')
const { BrowsingContext } = require('selenium-webdriver/bidi/generated/browsing_context')
const { Emulation } = require('selenium-webdriver/bidi/generated/emulation')

function recording(result = {}) {
  const sent = []
  return {
    sent,
    transport: {
      send: async (payload) => {
        sent.push(JSON.parse(JSON.stringify(payload)))
        return { result }
      },
    },
  }
}

describe('CDDL-added BiDi surface', function () {
  describe('browsingContext.captureScreenshot imageSize', function () {
    it('serializes imageSize with maxWidth and maxHeight', async function () {
      const { sent, transport } = recording({ data: 'iVBORw0KGgo=' })
      const browsingContext = new BrowsingContext(transport, DOMAIN_TOKEN)

      const result = await browsingContext.captureScreenshot({
        context: 'ctx-1',
        imageSize: { maxWidth: 640, maxHeight: 480 },
      })

      assert.strictEqual(result.data, 'iVBORw0KGgo=')
      assert.deepStrictEqual(sent, [
        {
          method: 'browsingContext.captureScreenshot',
          params: {
            context: 'ctx-1',
            imageSize: { maxWidth: 640, maxHeight: 480 },
          },
        },
      ])
    })

    it('allows specifying only one imageSize dimension', async function () {
      const { sent, transport } = recording({ data: 'iVBORw0KGgo=' })
      const browsingContext = new BrowsingContext(transport, DOMAIN_TOKEN)

      await browsingContext.captureScreenshot({
        context: 'ctx-1',
        imageSize: { maxWidth: 320 },
      })

      assert.deepStrictEqual(sent[0].params.imageSize, { maxWidth: 320 })
    })

    it('rejects out-of-range or non-integer imageSize bounds', async function () {
      const { transport } = recording({ data: 'iVBORw0KGgo=' })
      const browsingContext = new BrowsingContext(transport, DOMAIN_TOKEN)

      for (const imageSize of [{ maxWidth: 0 }, { maxHeight: 0 }, { maxWidth: -1 }, { maxHeight: 1.5 }]) {
        await assert.rejects(
          () => browsingContext.captureScreenshot({ context: 'ctx-1', imageSize }),
          ValidationError,
        )
      }
    })
  })

  describe('emulation.setTextLayoutModeOverride', function () {
    it('serializes a valid textLayoutMode override with contexts', async function () {
      const { sent, transport } = recording({})
      const emulation = new Emulation(transport, DOMAIN_TOKEN)

      await emulation.setTextLayoutModeOverride({
        textLayoutMode: 'mobile',
        contexts: ['ctx-1'],
      })

      assert.deepStrictEqual(sent, [
        {
          method: 'emulation.setTextLayoutModeOverride',
          params: {
            textLayoutMode: 'mobile',
            contexts: ['ctx-1'],
          },
        },
      ])
    })

    it('serializes explicit null to clear the textLayoutMode override', async function () {
      const { sent, transport } = recording({})
      const emulation = new Emulation(transport, DOMAIN_TOKEN)

      await emulation.setTextLayoutModeOverride({
        textLayoutMode: null,
        userContexts: ['uc-1'],
      })

      assert.deepStrictEqual(sent, [
        {
          method: 'emulation.setTextLayoutModeOverride',
          params: {
            textLayoutMode: null,
            userContexts: ['uc-1'],
          },
        },
      ])
    })

    it('rejects invalid or missing textLayoutMode values', async function () {
      const { transport } = recording({})
      const emulation = new Emulation(transport, DOMAIN_TOKEN)

      await assert.rejects(
        () => emulation.setTextLayoutModeOverride({ textLayoutMode: 'desktop' }),
        ValidationError,
      )
      await assert.rejects(() => emulation.setTextLayoutModeOverride({}), ValidationError)
    })
  })

  describe('browsingContext.startScreencast destinationFolder', function () {
    it('serializes destinationFolder when provided', async function () {
      const { sent, transport } = recording({ screencast: 'sc-1', path: '/tmp/screencasts/recording.webm' })
      const browsingContext = new BrowsingContext(transport, DOMAIN_TOKEN)

      const result = await browsingContext.startScreencast({
        context: 'ctx-1',
        destinationFolder: '/tmp/screencasts',
      })

      assert.strictEqual(result.screencast, 'sc-1')
      assert.strictEqual(result.path, '/tmp/screencasts/recording.webm')
      assert.deepStrictEqual(sent, [
        {
          method: 'browsingContext.startScreencast',
          params: {
            context: 'ctx-1',
            destinationFolder: '/tmp/screencasts',
          },
        },
      ])
    })

    it('omits destinationFolder when not provided', async function () {
      const { sent, transport } = recording({ screencast: 'sc-2', path: '/tmp/recording.webm' })
      const browsingContext = new BrowsingContext(transport, DOMAIN_TOKEN)

      const result = await browsingContext.startScreencast({ context: 'ctx-1' })

      assert.strictEqual(result.screencast, 'sc-2')
      assert.strictEqual(result.path, '/tmp/recording.webm')
      assert.strictEqual('destinationFolder' in sent[0].params, false)
    })

    it('rejects a non-string destinationFolder', async function () {
      const { transport } = recording({ screencast: 'sc-1', path: '/tmp/recording.webm' })
      const browsingContext = new BrowsingContext(transport, DOMAIN_TOKEN)

      await assert.rejects(
        () => browsingContext.startScreencast({ context: 'ctx-1', destinationFolder: 123 }),
        ValidationError,
      )
    })
  })
})
