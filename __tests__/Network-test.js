import $ from 'jquery';
import Network from '../lib/Network';

describe('Network.keepalive', () => {
    beforeEach(() => {
        window.fetch = jest.fn(() => Promise.resolve());
    });

    afterEach(() => {
        delete window.fetch;
    });

    it('puts the command in the URL path and not in the body', () => {
        Network('/api/').keepalive({command: 'ChatBot_ExitChats', chatIDs: [1, 2]});

        const [url, settings] = window.fetch.mock.calls[0];
        expect(url).toBe('/api/ChatBot_ExitChats');
        expect(settings.body.has('command')).toBe(false);
        expect(settings.body.get('chatIDs[0]')).toBe('1');
        expect(settings.keepalive).toBe(true);
    });

    it('adds the missing / to the endpoint and never sends the command in the body', () => {
        Network('/api').keepalive({command: 'ChatBot_ExitChats'});

        const [url, settings] = window.fetch.mock.calls[0];
        expect(url).toBe('/api/ChatBot_ExitChats');
        expect(settings.body.has('command')).toBe(false);
    });
});

describe('Network headers', () => {
    const getHeaders = () => ({Authorization: 'Bearer token'});

    beforeEach(() => {
        window.fetch = jest.fn(() => Promise.resolve());
        jest.spyOn($, 'ajax').mockImplementation(() => new $.Deferred());
    });

    afterEach(() => {
        delete window.fetch;
        jest.restoreAllMocks();
    });

    it('adds the getHeaders headers to post and keepalive requests', () => {
        const network = Network('/api/', getHeaders);
        network.post({command: 'Get'});
        network.keepalive({command: 'Get'});

        expect($.ajax.mock.calls[0][0].headers).toEqual({Authorization: 'Bearer token'});
        expect(window.fetch.mock.calls[0][1].headers).toEqual({Authorization: 'Bearer token'});
    });

    it('sends no headers without getHeaders', () => {
        const network = Network('/api/');
        network.post({command: 'Get'});
        network.keepalive({command: 'Get'});

        expect($.ajax.mock.calls[0][0].headers).toBeUndefined();
        expect(window.fetch.mock.calls[0][1].headers).toBeUndefined();
    });
});
