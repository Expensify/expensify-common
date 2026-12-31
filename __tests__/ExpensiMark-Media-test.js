import ExpensiMark from '../lib/ExpensiMark';

const parser = new ExpensiMark();
const link = (href, content) => `<a href="${href}" target="_blank" rel="noreferrer noopener">${content}</a>`;

describe('Markdown media URL boundaries', () => {
    test.each([
        ['query', 'https://example.com/image.png?w=1'],
        ['fragment', 'https://example.com/image.png#preview'],
        ['balanced query punctuation', 'https://example.com/image.png?filter[]=x&value=(a(b))'],
        ['encoded parentheses', 'https://example.com/image%28a%29.png?w=1'],
    ])('preserves a linked image with %s', (_name, source) => {
        const escapedSource = source.replaceAll('&', '&amp;');
        expect(parser.replace(`[![receipt](${source})](https://example.com/receipt(2))`)).toBe(link('https://example.com/receipt(2)', `<img src="${escapedSource}" alt="receipt" />`));
    });

    test('round-trips receipt HTML with two adjacent linked images', () => {
        const html =
            '<a href="https://example.com/receipt?rating=positive"><img src="https://example.com/good.png?width=168&canvas=168,168" alt=""></a>' +
            '<a href="https://example.com/receipt?rating=negative"><img src="https://example.com/bad.png?width=168&canvas=168,168" alt=""></a>';
        const markdown = parser.htmlToMarkdown(html);
        expect(markdown).toBe(
            '[!(https://example.com/good.png?width=168&canvas=168,168)](https://example.com/receipt?rating=positive)' +
                '[!(https://example.com/bad.png?width=168&canvas=168,168)](https://example.com/receipt?rating=negative)',
        );
        expect(parser.replace(markdown)).toBe(
            link('https://example.com/receipt?rating=positive', '<img src="https://example.com/good.png?width=168&amp;canvas=168,168" />') +
                link('https://example.com/receipt?rating=negative', '<img src="https://example.com/bad.png?width=168&amp;canvas=168,168" />'),
        );
    });

    test.each([
        ['shorthand images', '!(https://example.com/1.png)!(https://example.com/2.png)', '<img src="https://example.com/1.png" /><img src="https://example.com/2.png" />'],
        [
            'image then video',
            '![image](https://example.com/image.png?w=1)![video](https://example.com/video.mp4)',
            '<img src="https://example.com/image.png?w=1" alt="image" /><video data-expensify-source="https://example.com/video.mp4" >video</video>',
        ],
        [
            'videos',
            '!(https://example.com/1.mp4)!(https://example.com/2.mp4)',
            '<video data-expensify-source="https://example.com/1.mp4" ></video><video data-expensify-source="https://example.com/2.mp4" ></video>',
        ],
        [
            'image then link',
            '!(https://example.com/image.png?w=1)[receipt](https://example.com/receipt)',
            `<img src="https://example.com/image.png?w=1" />${link('https://example.com/receipt', 'receipt')}`,
        ],
    ])('keeps adjacent %s separate', (_name, markdown, expected) => {
        expect(parser.replace(markdown)).toBe(expected);
    });

    test.each(['mediaAttributeCache', 'videoAttributeCache'])('preserves %s and raw input on adjacent media', (cacheName) => {
        const image = 'https://example.com/image.png?w=1';
        const video = 'https://example.com/video.mp4';
        expect(
            parser.replace(`![receipt](${image})!(${video})`, {
                shouldKeepRawInput: true,
                extras: {[cacheName]: {[image]: 'data-expensify-width="80"', [video]: 'data-expensify-width="160"'}},
            }),
        ).toBe(
            `<img src="${image}" alt="receipt" data-raw-href="${image}" data-link-variant="labeled" data-expensify-width="80"/>` +
                `<video data-expensify-source="${video}" data-raw-href="${video}" data-link-variant="auto" data-expensify-width="160"></video>`,
        );
    });

    test('leaves unmatched closing parentheses outside an image', () => {
        expect(parser.replace('!(https://example.com/image.png))')).toBe('<img src="https://example.com/image.png" />)');
    });

    test.each([
        ['video', '<video data-expensify-source="https://example.com/clip1).mp4" data-expensify-width="80">clip</video>', 'https://example.com/clip1%29.mp4'],
        ['image', '<img src="https://example.com/a(b)c).png" alt="clip" data-expensify-width="80" />', 'https://example.com/a(b)c%29.png'],
        ['video with a decimal entity', '<video data-expensify-source="https://example.com/clip&#41;.mp4" data-expensify-width="80">clip</video>', 'https://example.com/clip%29.mp4'],
        ['image with a hexadecimal entity', '<img src="https://example.com/a&#x29;.png" alt="clip" data-expensify-width="80" />', 'https://example.com/a%29.png'],
        ['image with balanced entities', '<img src="https://example.com/a&lpar;b&rpar;.png" alt="clip" data-expensify-width="80" />', 'https://example.com/a(b).png'],
        ['image with an unmatched opening parenthesis', '<img src="https://example.com/a.png?s=(" alt="clip" data-expensify-width="80" />', 'https://example.com/a.png?s=%28'],
    ])('round-trips the parentheses in the URL of %s', (_name, html, source) => {
        const cache = {};
        const markdown = parser.htmlToMarkdown(html, {
            mediaAttributeCachingFn: (mediaSource, attrs) => {
                cache[mediaSource] = attrs;
            },
        });
        expect(markdown).toBe(`![clip](${source})`);
        const result = parser.replace(markdown, {extras: {mediaAttributeCache: cache}});
        expect(result).toContain(`="${source}"`);
        expect(result).toContain('data-expensify-width="80"');
        expect(parser.htmlToMarkdown(result)).toBe(markdown);
    });

    test('keeps adjacent linked images separate when a URL has an unmatched opening parenthesis', () => {
        const html = '<a href="https://example.com/1"><img src="https://example.com/a.png?s=("></a><a href="https://example.com/2"><img src="https://example.com/b.png?w=1"></a>';
        expect(parser.replace(parser.htmlToMarkdown(html))).toBe(
            link('https://example.com/1', '<img src="https://example.com/a.png?s=%28" />') + link('https://example.com/2', '<img src="https://example.com/b.png?w=1" />'),
        );
    });

    test.each([
        ['image', '![v](https://example.com/a.png?q=[)](https://example.com)', `<img src="https://example.com/a.png?q=[" alt="v" />](${link('https://example.com', 'https://example.com')})`],
        ['linked image', '[![v](https://example.com/a.png?q=[)](https://example.com)', link('https://example.com', '<img src="https://example.com/a.png?q=[" alt="v" />')],
        [
            'image before a link',
            '![v](https://example.com/a.png?q=[) [text](https://example.com)',
            `<img src="https://example.com/a.png?q=[" alt="v" /> ${link('https://example.com', 'text')}`,
        ],
    ])('does not pair an unmatched bracket in a media URL with a link: %s', (_name, markdown, expected) => {
        expect(parser.replace(markdown)).toBe(expected);
    });

    test.each(['', ' text)'])('preserves an unmatched opening parenthesis before trailing text %s', (suffix) => {
        expect(parser.replace(`!(https://example.com/a(b.png)${suffix}`)).toBe(`<img src="https://example.com/a(b.png" />${suffix}`);
    });

    test('does not convert an image in a code fence inside an invalid outer candidate', () => {
        expect(parser.replace('!(bad\n```\n!(https://example.com/a.png)\n```\n)')).toBe('!(bad<br /><pre>!(https://example.com/a.png)<br /></pre>)');
    });

    test('does not convert media inside trusted code tags', () => {
        const input = '!(bad<code>!(https://example.com/a.png)</code>)';
        expect(parser.replace(input, {shouldEscapeText: false, filterRules: ['image', 'video']})).toBe(input);
    });

    test('still finds valid media inside an invalid outer image label', () => {
        expect(parser.replace('![![inner](https://example.com/a.png)](invalid)')).toBe('![<img src="https://example.com/a.png" alt="inner" />](invalid)');
    });

    test('still finds valid media inside an outer image that ends in inline code', () => {
        expect(parser.replace('![![inner](https://example.com/a.png) `code](https://example.com/b.png)`')).toBe(
            '![<img src="https://example.com/a.png" alt="inner" /> <code>code](https://example.com/b.png)</code>',
        );
    });

    test('preserves the raw URLs of adjacent linked images', () => {
        const image = (source) => `<img src="${source}" data-raw-href="${source}" data-link-variant="auto" />`;
        const rawLink = (href, content) => `<a href="${href}" data-raw-href="${href}" data-link-variant="labeled" target="_blank" rel="noreferrer noopener">${content}</a>`;
        expect(parser.replace('[!(https://example.com/a.png?w=1)](https://example.com/a)[!(https://example.com/b.png?w=2)](https://example.com/b)', {shouldKeepRawInput: true})).toBe(
            rawLink('https://example.com/a', image('https://example.com/a.png?w=1')) + rawLink('https://example.com/b', image('https://example.com/b.png?w=2')),
        );
    });

    test('keeps a long chain of adjacent images separate', () => {
        const markdown = '!(https://example.com/a.png?w=1)';
        expect(parser.replace(markdown.repeat(1000), {filterRules: ['image']})).toBe('<img src="https://example.com/a.png?w=1" />'.repeat(1000));
    });

    test('preserves query punctuation in ordinary links and autolinks', () => {
        const url = 'https://example.com/receipt?filter[]=x&value=(a(b))';
        const escapedUrl = url.replaceAll('&', '&amp;');
        expect(parser.replace(`[receipt](${url}) ${url}`)).toBe(`${link(escapedUrl, 'receipt')} ${link(escapedUrl, escapedUrl)}`);
    });
});
