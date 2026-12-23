/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://secure.expensify.com/"}
 */
import $ from 'jquery';
import Iframify from '../lib/jquery.expensifyIframify';

function sendMessage(origin, data, source = document.getElementById('secureFrame').contentWindow) {
    window.dispatchEvent(new MessageEvent('message', {origin, data, source}));
}

describe('expensifyIframify on the secure host', () => {
    const receivedMessages = [];

    beforeAll(() => {
        Iframify.load($);
        document.body.innerHTML = '<iframe id="secureFrame"></iframe>';
        $('#secureFrame').expensifyIframeify('on', 'say', (data) => receivedMessages.push(data));
    });

    beforeEach(() => {
        receivedMessages.length = 0;
    });

    test('keeps the host without its subdomain as the document domain', () => {
        expect(document.domain).toBe('expensify.com');
    });

    test('accepts messages from pages on the host with and without a subdomain', () => {
        sendMessage('https://www.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('https://expensify.com', 'iframeify:secureFrame:say☢{"msg":"hi"}');
        expect(receivedMessages).toEqual([{msg: 'hello'}, {msg: 'hi'}]);
    });

    test('rejects messages from a listed origin that is not allowed to talk to this page', () => {
        sendMessage('https://staging.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('https://expensify.com.dev', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        expect(receivedMessages).toEqual([]);
    });
});
