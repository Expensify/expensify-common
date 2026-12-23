/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://expensify.com/"}
 */
import $ from 'jquery';
import Iframify from '../lib/jquery.expensifyIframify';

function sendMessage(origin, data, source = document.getElementById('secureFrame').contentWindow) {
    window.dispatchEvent(new MessageEvent('message', {origin, data, source}));
}

describe('expensifyIframify on a host without a subdomain', () => {
    const receivedMessages = [];

    beforeAll(() => {
        Iframify.load($);
        document.body.innerHTML = '<iframe id="secureFrame"></iframe>';
        $('#secureFrame').expensifyIframeify('on', 'say', (data) => receivedMessages.push(data));
    });

    beforeEach(() => {
        receivedMessages.length = 0;
    });

    test('uses the whole host as the document domain', () => {
        expect(document.domain).toBe('expensify.com');
    });

    test('accepts messages from an origin allowed to talk to this page', () => {
        sendMessage('https://secure.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('https://expensify.com', 'iframeify:secureFrame:say☢{"msg":"hi"}');
        expect(receivedMessages).toEqual([{msg: 'hello'}, {msg: 'hi'}]);
    });

    test('rejects messages from a listed origin that is not allowed to talk to this page', () => {
        sendMessage('https://www.expensify.com', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        sendMessage('https://secure.expensify.com.dev', 'iframeify:secureFrame:say☢{"msg":"hello"}');
        expect(receivedMessages).toEqual([]);
    });
});
