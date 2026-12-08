/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://secure.expensify.com/"}
 */
import $ from 'jquery';
import Iframify from '../lib/jquery.expensifyIframify';

function sendMessage(origin, data, source) {
    window.dispatchEvent(new MessageEvent('message', {origin, data, source}));
}

describe('expensifyIframify inside an iframe', () => {
    const receivedMessages = [];
    let parentWindow;
    let otherWindow;

    beforeAll(() => {
        // Windows outside this page's own iframes stand in for the embedding page and an unrelated window
        document.body.innerHTML = '<iframe class="nested"></iframe><iframe id="holder"></iframe>';
        const holderDocument = document.getElementById('holder').contentDocument;
        holderDocument.body.innerHTML = '<iframe id="parent"></iframe><iframe id="other"></iframe>';
        parentWindow = holderDocument.getElementById('parent').contentWindow;
        otherWindow = holderDocument.getElementById('other').contentWindow;
        Object.defineProperty(window, 'parent', {configurable: true, value: parentWindow});

        Iframify.load($);
        $('.nested').expensifyIframeify('on', 'say', (data) => receivedMessages.push(data));
    });

    beforeEach(() => {
        receivedMessages.length = 0;
    });

    test('accepts a message from the embedding page', () => {
        sendMessage('https://www.expensify.com', 'iframeify:say☢{"msg":"hello"}', parentWindow);
        expect(receivedMessages).toEqual([{msg: 'hello'}]);
    });

    test('accepts a message without an id from an iframe embedded in the page', () => {
        sendMessage('https://secure.expensify.com', 'iframeify:say☢{"msg":"hello"}', $('.nested')[0].contentWindow);
        expect(receivedMessages).toEqual([{msg: 'hello'}]);
    });

    test('rejects a message from another window', () => {
        sendMessage('https://www.expensify.com', 'iframeify:say☢{"msg":"hello"}', otherWindow);
        expect(receivedMessages).toEqual([]);
    });

    test('rejects a message without a source', () => {
        sendMessage('https://www.expensify.com', 'iframeify:say☢{"msg":"hello"}', null);
        expect(receivedMessages).toEqual([]);
    });
});
