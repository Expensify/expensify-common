/**
 * @jest-environment jsdom
 * @jest-environment-options {"url": "https://www.expensify.com/"}
 */
import $ from 'jquery';
import Iframify from '../lib/jquery.expensifyIframify';

function sendMessage(data, source) {
    window.dispatchEvent(new MessageEvent('message', {origin: 'https://secure.expensify.com', data, source}));
}

describe('expensifyIframify with an iframe without an id', () => {
    const receivedMessages = [];

    beforeAll(() => {
        Iframify.load($);
        document.body.innerHTML = '<iframe></iframe>';
        $('iframe').eq(0).expensifyIframeify();
        $('iframe')
            .eq(0)
            .expensifyIframeify('on', 'say', (data) => receivedMessages.push(data));
    });

    beforeEach(() => {
        receivedMessages.length = 0;
    });

    test('accepts a message without an id from the iframe', () => {
        sendMessage('iframeify:say☢{"msg":"hello"}', $('iframe')[0].contentWindow);
        expect(receivedMessages).toEqual([{msg: 'hello'}]);
    });

    test('rejects a message without an id from a window that is not an iframe of this page', () => {
        sendMessage('iframeify:say☢{"msg":"hello"}', window);
        expect(receivedMessages).toEqual([]);
    });
});
