/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://www.expensify.com/"}
 */
import $ from 'jquery';
import Iframify from '../lib/jquery.expensifyIframify';

function sendMessage(origin, data, source = document.getElementById('secureFrame').contentWindow) {
    window.dispatchEvent(new MessageEvent('message', {origin, data, source}));
}

describe('expensifyIframify', () => {
    const receivedMessages = [];

    beforeAll(() => {
        Iframify.load($);
        document.body.innerHTML = '<iframe id="secureFrame"></iframe>';
        $('#secureFrame').expensifyIframeify('on', 'say', (data) => receivedMessages.push(data));
    });

    beforeEach(() => {
        document.body.innerHTML = '<iframe id="secureFrame"></iframe>';
        receivedMessages.length = 0;
    });

    test('accepts messages from an origin allowed to talk to this page', () => {
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('https://www.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hi"}');
        expect(receivedMessages).toEqual([{msg: 'hello'}, {msg: 'hi'}]);
    });

    test('rejects messages from a listed origin that is not allowed to talk to this page', () => {
        sendMessage('https://cdn.plaid.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('https://www.google.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('https://expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        expect(receivedMessages).toEqual([]);
    });

    test('rejects messages from an origin that is not listed', () => {
        sendMessage('https://evil.example.com', 'iframeify:secureFrame:say☢{"msg":"<img src=x onerror=alert(1)>"}');
        expect(receivedMessages).toEqual([]);
    });

    test('rejects messages from the null origin', () => {
        sendMessage('null', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        expect(receivedMessages).toEqual([]);
    });

    test('rejects messages from origins matching Object.prototype keys', () => {
        sendMessage('constructor', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('__proto__', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        expect(receivedMessages).toEqual([]);
    });

    test('rejects a message without a source', () => {
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}', null);
        expect(receivedMessages).toEqual([]);
    });

    test('rejects a message from a window that is not an iframe of this page', () => {
        const innerDocument = document.getElementById('secureFrame').contentDocument;
        innerDocument.body.innerHTML = '<iframe id="secureFrame"></iframe>';
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}', innerDocument.getElementById('secureFrame').contentWindow);
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}', window);
        expect(receivedMessages).toEqual([]);
    });

    test('rejects a message from another iframe of this page that names the registered iframe', () => {
        $('body').append('<iframe id="otherFrame"></iframe>');
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}', document.getElementById('otherFrame').contentWindow);
        expect(receivedMessages).toEqual([]);
    });

    test('accepts a message from an iframe re-created with the same id', () => {
        $('#secureFrame').remove();
        $('body').append('<iframe id="secureFrame"></iframe>');
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        expect(receivedMessages).toEqual([{msg: 'hello'}]);
    });

    test('accepts a message from each of two iframes that share an id', () => {
        $('body').append('<iframe id="secureFrame"></iframe>');
        const frames = $('iframe').toArray();
        expect(frames).toHaveLength(2);
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"first"}', frames[0].contentWindow);
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"second"}', frames[1].contentWindow);
        expect(receivedMessages).toEqual([{msg: 'first'}, {msg: 'second'}]);
    });
});
