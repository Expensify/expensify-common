/* eslint-disable no-useless-concat */
import ExpensiMark from '../lib/ExpensiMark';

const parser = new ExpensiMark();

// Words wrapped in * successfully replaced with <strong></strong>
test('Test bold markdown replacement', () => {
    const boldTestStartString = 'This is a *sentence,* and it has some *punctuation, words, and spaces*. ' + '*test* * testing* test*test*test. * testing * *testing *';
    const boldTestReplacedString =
        'This is a <strong>sentence,</strong> and it has some <strong>punctuation, words, and spaces</strong>. ' + '<strong>test</strong> * testing* test*test*test. * testing * *testing *';

    expect(parser.replace(boldTestStartString)).toBe(boldTestReplacedString);
});

// Multi-line text wrapped in * is successfully replaced with <strong></strong>
test('Test multi-line bold markdown replacement', () => {
    const testString = '*Here is a multi-line\ncomment that should\nbe bold*';
    const replacedString = '<strong>Here is a multi-line<br />comment that should<br />be bold</strong>';

    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test bold within code blocks is skipped', () => {
    const testString = 'bold\n```\n*not a bold*\n```\nThis is *bold*';
    const replacedString = 'bold<br /><pre>*not&#32;a&#32;bold*<br /></pre>This is <strong>bold</strong>';
    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test special character plus _ ahead asterisk still result in bold', () => {
    const testString = 'This is a !_*bold*';
    const replacedString = 'This is a !_<strong>bold</strong>';
    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test a word plus _ ahead asterisk not result in bold', () => {
    const testString = 'This is not a_*bold*';
    const replacedString = 'This is not a_*bold*';
    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test _ ahead asterisk still result in bold', () => {
    const testString = 'This is a ~_*bold*';
    const replacedString = 'This is a ~_<strong>bold</strong>';
    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test heading markdown replacement', () => {
    let testString = '# Heading should not have new line after it.\n';
    expect(parser.replace(testString)).toBe('<h1>Heading should not have new line after it.</h1>');

    testString = '# Heading should have only one new line after it.\n\n';
    expect(parser.replace(testString)).toBe('<h1>Heading should have only one new line after it.</h1><br />');

    testString = '# hello test.com';
    expect(parser.replace(testString)).toBe('<h1>hello <a href="https://test.com" target="_blank" rel="noreferrer noopener">test.com</a></h1>');

    testString = '# hello test@gmail.com';
    expect(parser.replace(testString)).toBe('<h1>hello <a href="mailto:test@gmail.com">test@gmail.com</a></h1>');
});

// Sections starting with > are successfully wrapped with <blockquote></blockquote>
test('Test quote markdown replacement', () => {
    const quoteTestStartString = '> This is a *quote* that started on a new line.\nHere is a >quote that did not\n```\nhere is a codefenced quote\n>it should not be quoted\n```';
    const quoteTestReplacedString =
        '<blockquote>This is a <strong>quote</strong> that started on a new line.</blockquote>Here is a &gt;quote that did not<br /><pre>here&#32;is&#32;a&#32;codefenced&#32;quote<br />&gt;it&#32;should&#32;not&#32;be&#32;quoted<br /></pre>';

    expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
});

test('Test quote markdown replacement with shouldEscapeText set as false', () => {
    const quoteTestStartString = '> This is a *quote* that started on a new line.\nHere is a >quote that did not\n```\nhere is a codefenced quote\n>it should not be quoted\n```';
    const quoteTestReplacedString =
        '<blockquote>This is a <strong>quote</strong> that started on a new line.</blockquote>Here is a >quote that did not<br /><pre>here&#32;is&#32;a&#32;codefenced&#32;quote<br />>it&#32;should&#32;not&#32;be&#32;quoted<br /></pre>';

    expect(parser.replace(quoteTestStartString, {shouldEscapeText: false})).toBe(quoteTestReplacedString);
});

// Words wrapped in _ successfully replaced with <em></em>
test('Test italic markdown replacement', () => {
    const italicTestStartString = 'This is a _sentence,_ and it has some _punctuation, words, and spaces_. ___ _italic__ _test_ _ testing_ test_test_test. _ test _ _test _';
    const italicTestReplacedString =
        'This is a <em>sentence,</em> and it has some <em>punctuation, words, and spaces</em>. ___ <em>italic</em>_ <em>test</em> _ testing_ test_test_test. _ test _ _test _';
    expect(parser.replace(italicTestStartString)).toBe(italicTestReplacedString);
});

test('Test italic markdown replacement', () => {
    const italicTestStartString = 'Note that _this is correctly italicized_\n' + 'Note that `_this is correctly not italicized_` and _following inline contents are italicized_';

    const italicTestReplacedString =
        'Note that <em>this is correctly italicized</em><br />' + 'Note that <code>_this is correctly not italicized_</code> and <em>following inline contents are italicized</em>';

    expect(parser.replace(italicTestStartString)).toBe(italicTestReplacedString);
});

// Multi-line text wrapped in _ is successfully replaced with <em></em>
test('Test multi-line italic markdown replacement', () => {
    const testString = '_Here is a multi-line\ncomment that should\nbe italic_ \n_\n_test\n_';
    const replacedString = '<em>Here is a multi-line<br />comment that should<br />be italic</em> <br />_<br />_test<br />_';

    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test italic markdown replacement with word boundary and undercores', () => {
    const testString = 'hello_world ' + 'hello__world ' + 'h_ello_ ' + '_hello_ ' + '___hello_ ' + '___hello______';
    const replacedString = 'hello_world ' + 'hello__world ' + 'h_ello_ ' + '<em>hello</em> ' + '__<em>hello</em> ' + '__<em>hello</em>_____';
    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test italic markdown replacement with consecutive italicized strings with no space', () => {
    const testString = '_hello_world_ ' + '_hello__world_ ' + '_hello_';
    const replacedString = '<em>hello_world</em> ' + '<em>hello</em><em>world</em> ' + '<em>hello</em>';
    expect(parser.replace(testString)).toBe(replacedString);
});

test('Test quote markdown combined multi-line italic/bold/strikethrough markdown replacement', () => {
    let testString = '_test\n> test_';
    let replacedString = '_test<br /><blockquote>test_</blockquote>';

    expect(parser.replace(testString)).toBe(replacedString);

    testString = '*test\n> test*';
    replacedString = '*test<br /><blockquote>test*</blockquote>';

    expect(parser.replace(testString)).toBe(replacedString);

    testString = '~test\n> test~';
    replacedString = '~test<br /><blockquote>test~</blockquote>';

    expect(parser.replace(testString)).toBe(replacedString);
});

// Words wrapped in ~ successfully replaced with <del></del>
test('Test strikethrough markdown replacement', () => {
    const strikethroughTestStartString = 'This is a ~sentence,~ and it has some ~punctuation, words, and spaces~. ~test~ ~ testing~ test~test~test. ~ testing ~ ~testing ~';
    const strikethroughTestReplacedString =
        'This is a <del>sentence,</del> and it has some <del>punctuation, words, and spaces</del>. <del>test</del> ~ testing~ test~test~test. ~ testing ~ ~testing ~';
    expect(parser.replace(strikethroughTestStartString)).toBe(strikethroughTestReplacedString);
});

// Multi-line text wrapped in ~ is successfully replaced with <del></del>
test('Test multi-line strikethrough markdown replacement', () => {
    const testString = '~Here is a multi-line\ncomment that should\nhave strikethrough applied~';
    const replacedString = '<del>Here is a multi-line<br />comment that should<br />have strikethrough applied</del>';

    expect(parser.replace(testString)).toBe(replacedString);
});

// Emails containing _ are successfully wrapped in a mailto anchor tag
test('Test markdown replacement for emails and email links containing bold/strikethrough/italic', () => {
    let testInput = 'a_b@gmail.com';
    expect(parser.replace(testInput)).toBe('<a href="mailto:a_b@gmail.com">a_b@gmail.com</a>');

    testInput = '[text](a_b@gmail.com)';
    expect(parser.replace(testInput)).toBe('<a href="mailto:a_b@gmail.com">text</a>');
});

// Single-line emails wrapped in *_~ are successfully wrapped in a mailto anchor tag
test('Test markdown replacement for emails wrapped in bold/strikethrough/italic in a single line', () => {
    let testInput = '~abc@gmail.com~';
    expect(parser.replace(testInput)).toBe('<del><a href="mailto:abc@gmail.com">abc@gmail.com</a></del>');

    testInput = '*abc@gmail.com*';
    expect(parser.replace(testInput)).toBe('<strong><a href="mailto:abc@gmail.com">abc@gmail.com</a></strong>');

    testInput = '_abc@gmail.com_';
    expect(parser.replace(testInput)).toBe('<em><a href="mailto:abc@gmail.com">abc@gmail.com</a></em>');

    testInput = '~*_abc@gmail.com_*~';
    expect(parser.replace(testInput)).toBe('<del><strong><em><a href="mailto:abc@gmail.com">abc@gmail.com</a></em></strong></del>');

    testInput = '[text](~abc@gmail.com~)';
    expect(parser.replace(testInput)).toBe('[text](<del><a href="mailto:abc@gmail.com">abc@gmail.com</a></del>)');

    testInput = '[text](*abc@gmail.com*)';
    expect(parser.replace(testInput)).toBe('[text](<strong><a href="mailto:abc@gmail.com">abc@gmail.com</a></strong>)');

    testInput = '[text](_abc@gmail.com_)';
    expect(parser.replace(testInput)).toBe('[text](<em><a href="mailto:abc@gmail.com">abc@gmail.com</a></em>)');

    testInput = '[text](~*_abc@gmail.com_*~)';
    expect(parser.replace(testInput)).toBe('[text](<del><strong><em><a href="mailto:abc@gmail.com">abc@gmail.com</a></em></strong></del>)');
});

// Multi-line emails wrapped in *_~ are successfully wrapped in a mailto anchor tag
test('Test markdown replacement for emails wrapped in bold/strikethrough/italic in multi-line', () => {
    let testInput = '~abc@gmail.com\ndef@gmail.com~';
    let result = '<del><a href="mailto:abc@gmail.com">abc@gmail.com</a><br />' + '<a href="mailto:def@gmail.com">def@gmail.com</a></del>';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '*abc@gmail.com\ndef@gmail.com*';
    result = '<strong><a href="mailto:abc@gmail.com">abc@gmail.com</a><br />' + '<a href="mailto:def@gmail.com">def@gmail.com</a></strong>';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '_abc@gmail.com\ndef@gmail.com_';
    result = '<em><a href="mailto:abc@gmail.com">abc@gmail.com</a><br />' + '<a href="mailto:def@gmail.com">def@gmail.com</a></em>';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '~*_abc@gmail.com\ndef@gmail.com_*~';
    result = '<del><strong><em><a href="mailto:abc@gmail.com">abc@gmail.com</a><br />' + '<a href="mailto:def@gmail.com">def@gmail.com</a></em></strong></del>';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '_email@test.com\n_email2@test.com\n\nemail3@test.com_';
    result =
        '<em><a href="mailto:email@test.com">email@test.com</a><br />' +
        '<a href="mailto:_email2@test.com">_email2@test.com</a><br /><br />' +
        '<a href="mailto:email3@test.com">email3@test.com</a></em>';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '[text](~abc@gmail.com)\n[text](def@gmail.com~)';
    result = '[text](<del><a href="mailto:abc@gmail.com">abc@gmail.com</a>)<br />' + '[text](<a href="mailto:def@gmail.com">def@gmail.com</a></del>)';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '[text](*abc@gmail.com)\n[text](def@gmail.com*)';
    result = '[text](<strong><a href="mailto:abc@gmail.com">abc@gmail.com</a>)<br />' + '[text](<a href="mailto:def@gmail.com">def@gmail.com</a></strong>)';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '[text](_abc@gmail.com)\n[text](def@gmail.com_)';
    result = '<a href="mailto:_abc@gmail.com">text</a><br />' + '[text](<a href="mailto:def@gmail.com">def@gmail.com</a>_)';
    expect(parser.replace(testInput)).toBe(result);

    testInput = '[text](~*_abc@gmail.com)\n[text](def@gmail.com_*~)';
    result = '[text](<del><strong><em><a href="mailto:abc@gmail.com">abc@gmail.com</a>)<br />' + '[text](<a href="mailto:def@gmail.com">def@gmail.com</a></em></strong></del>)';
    expect(parser.replace(testInput)).toBe(result);
});

// Check emails within other markdown
test('Test emails within other markdown', () => {
    const testString =
        '> test@example.com\n' + '```\ntest@example.com\n```\n' + '`test@example.com`\n' + '_test@example.com_ ' + '_test@example.com__ ' + '__test@example.com__ ' + '__test@example.com_';
    const result =
        '<blockquote><a href="mailto:test@example.com">test@example.com</a></blockquote>' +
        '<pre>test@example.com<br /></pre>' +
        '<code>test@example.com</code><br />' +
        '<em><a href="mailto:test@example.com">test@example.com</a></em> ' +
        '<em><a href="mailto:test@example.com">test@example.com</a></em>_ ' +
        '<em><a href="mailto:_test@example.com">_test@example.com</a></em>_ ' +
        '<em><a href="mailto:_test@example.com">_test@example.com</a></em>';
    expect(parser.replace(testString)).toBe(result);
});

// Check email regex's validity at various limits
test('Test markdown replacement for valid emails', () => {
    const testString =
        'A simple email: abc.new@gmail.com, ' +
        'or a very short one a@example.com ' +
        'hitting the maximum domain length (63 chars) test@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com ' +
        'or the maximum address length (64 chars) sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@test.com ' +
        'overall length of 254 averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com ' +
        'domain with many dashes sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asj-j-s-sjdjdjdjd-jdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdke.com.ab.net.aa.bb.cc.dd.ee ' +
        ' how about a domain with repeated labels of 63 chars test@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.com ' +
        'max length email with italics ' +
        '_averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com_ ' +
        ' xn-- style domain test@xn--diseolatinoamericano-76b.com ' +
        'or a more complex case where we need to determine where to apply italics markdown ' +
        '_email@test.com\n_email2@test.com\n\nemail3@test.com_ ' +
        'some unusual, but valid prefixes -test@example.com ' +
        ' and _test@example.com ' +
        'a max length email enclosed in brackets ' +
        '(averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com) ' +
        'max length email with ellipsis ending ' +
        'averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com... ' +
        'try a markdown link with a valid max-length email ' +
        '[text](sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com.a.aa.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjasfff)' +
        '$--test@gmail.com';
    const result =
        'A simple email: <a href="mailto:abc.new@gmail.com">abc.new@gmail.com</a>, ' +
        'or a very short one <a href="mailto:a@example.com">a@example.com</a> ' +
        'hitting the maximum domain length (63 chars) <a href="mailto:test@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com">test@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com</a> ' +
        'or the maximum address length (64 chars) <a href="mailto:sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@test.com">sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@test.com</a> ' +
        'overall length of 254 <a href="mailto:averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com">averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com</a> ' +
        'domain with many dashes <a href="mailto:sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asj-j-s-sjdjdjdjd-jdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdke.com.ab.net.aa.bb.cc.dd.ee">sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asj-j-s-sjdjdjdjd-jdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdke.com.ab.net.aa.bb.cc.dd.ee</a> ' +
        ' how about a domain with repeated labels of 63 chars <a href="mailto:test@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.com">test@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekasgasgasgasgashfnfn.com</a> ' +
        'max length email with italics ' +
        '<em><a href="mailto:averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com">averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com</a></em> ' +
        ' xn-- style domain <a href="mailto:test@xn--diseolatinoamericano-76b.com">test@xn--diseolatinoamericano-76b.com</a> ' +
        'or a more complex case where we need to determine where to apply italics markdown ' +
        '<em><a href="mailto:email@test.com">email@test.com</a><br />' +
        '<a href="mailto:_email2@test.com">_email2@test.com</a><br /><br />' +
        '<a href="mailto:email3@test.com">email3@test.com</a></em> ' +
        'some unusual, but valid prefixes <a href="mailto:-test@example.com">-test@example.com</a> ' +
        ' and <a href="mailto:_test@example.com">_test@example.com</a> ' +
        'a max length email enclosed in brackets ' +
        '(<a href="mailto:averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com">averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com</a>) ' +
        'max length email with ellipsis ending ' +
        '<a href="mailto:averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com">averylongaddresspartthatalmostwillreachthelimitofcharsperaddress@nowwejustneedaverylongdomainpartthatwill.reachthetotallengthlimitforthewholeemailaddress.whichis254charsaccordingtothePHPvalidate-email-filter.extendingthetestlongeruntilwereachtheright.com</a>... ' +
        'try a markdown link with a valid max-length email ' +
        '<a href="mailto:sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com.a.aa.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjasfff">text</a>' +
        '$<a href="mailto:--test@gmail.com">--test@gmail.com</a>';
    expect(parser.replace(testString)).toBe(result);
});

test('Test markdown replacement for invalid emails', () => {
    const testString =
        'Replace the valid email part within a string ' +
        '.test@example.com ' +
        '$test@gmail.com ' +
        'test..new@example.com ' +
        'Some chars that are not allowed within emails ' +
        'test{@example.com ' +
        'domain length over limit test@averylongdomainpartoftheemailthatwillgooverthelimitasitismorethan63chars.com ' +
        'address over limit averylongaddresspartoftheemailthatwillgovoerthelimitasitismorethan64chars@example.com ' +
        'overall length too long ' +
        'sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com.a.aa.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjasfffa ' +
        'invalid domain start/end ' +
        'test@example-.com ' +
        'test@-example-.com ' +
        'test@example.a ' +
        '[text](sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com.a.aa.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjasfffa)';
    const result =
        'Replace the valid email part within a string ' +
        '.<a href="mailto:test@example.com">test@example.com</a> ' +
        '$<a href="mailto:test@gmail.com">test@gmail.com</a> ' +
        'test..<a href="mailto:new@example.com">new@example.com</a> ' +
        'Some chars that are not allowed within emails ' +
        'test{@example.com ' +
        'domain length over limit test@averylongdomainpartoftheemailthatwillgooverthelimitasitismorethan63chars.com ' +
        'address over limit averylongaddresspartoftheemailthatwillgovoerthelimitasitismorethan64chars@example.com ' +
        'overall length too long ' +
        'sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com.a.aa.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjasfffa ' +
        'invalid domain start/end ' +
        'test@example-.com ' +
        'test@-example-.com ' +
        'test@example.a ' +
        '[text](sjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcjab@asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.com.a.aa.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjdkekejdcjdkeekcj.asjjssjdjdjdjdjdjjeiwiwiwowkdjdjdieikdjfidekjcjasfffa)';
    expect(parser.replace(testString)).toBe(result);
});

test('Test markdown replacement for emojis with emails', () => {
    const testString =
        'Replace the emoji with link ' +
        '[😄](abc@gmail.com) ' +
        '[😄]( abc@gmail.com) ' +
        '[😄] abc@gmail.com ' +
        '[😄]((abc@gmail.com)) ' +
        '[😄abc@gmail.com](abc@gmail.com) ' +
        '[😄 abc@gmail.com ](abc@gmail.com) ';
    const result =
        'Replace the emoji with link ' +
        '<a href="mailto:abc@gmail.com"><emoji>😄</emoji></a> ' +
        '[<emoji>😄</emoji>]( <a href="mailto:abc@gmail.com">abc@gmail.com</a>) ' +
        '[<emoji>😄</emoji>] <a href="mailto:abc@gmail.com">abc@gmail.com</a> ' +
        '[<emoji>😄</emoji>]((<a href="mailto:abc@gmail.com">abc@gmail.com</a>)) ' +
        '<a href="mailto:abc@gmail.com"><emoji>😄</emoji>abc@gmail.com</a> ' +
        '<a href="mailto:abc@gmail.com"><emoji>😄</emoji> abc@gmail.com</a> ';
    expect(parser.replace(testString)).toBe(result);
});

test('Test markdown replacement for composite emoji', () => {
    const testString = 'Replace composite emoji with only one emoji tag ' + '😶‍🌫️ ' + '🧑‍🔧 ' + '👨‍🏫 ' + '👨🏾‍❤️‍👨🏽 ';
    const result = 'Replace composite emoji with only one emoji tag ' + '<emoji>😶‍🌫️</emoji> ' + '<emoji>🧑‍🔧</emoji> ' + '<emoji>👨‍🏫</emoji> ' + '<emoji>👨🏾‍❤️‍👨🏽</emoji> ';
    expect(parser.replace(testString)).toBe(result);
});

test('Test markdown replacement for custom emojis using Unicode Private Use Area', () => {
    const testString = 'Replace custom emoji with an emoji tag ' + '\uE100';
    const result = 'Replace custom emoji with an emoji tag ' + '<emoji>\uE100</emoji>';
    expect(parser.replace(testString)).toBe(result);
});

// Markdown style links replaced successfully
test('Test markdown style links', () => {
    let testString =
        "Go to [Expensify](https://www.expensify.com) to learn more. [Expensify](www.expensify.com) [Expensify](expensify.com) [It's really the coolest](expensify.com) [`Some` Special cases - + . = , '](expensify.com/some?query=par|am)";
    let resultString =
        'Go to <a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a> to learn more. <a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a> <a href="https://expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a> <a href="https://expensify.com" target="_blank" rel="noreferrer noopener">It&#x27;s really the coolest</a> <a href="https://expensify.com/some?query=par|am" target="_blank" rel="noreferrer noopener"><code>Some</code> Special cases - + . = , &#x27;</a>';
    expect(parser.replace(testString)).toBe(resultString);

    testString =
        "Go to [Localhost](http://localhost:3000) to learn more. [Expensify](www.expensify.com) [Expensify](expensify.com) [It's really the coolest](expensify.com) [`Some` Special cases - + . = , '](expensify.com/some?query=par|am)";
    resultString =
        'Go to <a href="http://localhost:3000" target="_blank" rel="noreferrer noopener">Localhost</a> to learn more. <a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a> <a href="https://expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a> <a href="https://expensify.com" target="_blank" rel="noreferrer noopener">It&#x27;s really the coolest</a> <a href="https://expensify.com/some?query=par|am" target="_blank" rel="noreferrer noopener"><code>Some</code> Special cases - + . = , &#x27;</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

// Critical Markdown style links replaced successfully
test('Test critical markdown style links', () => {
    const testString =
        'Testing ' +
        '[~strikethrough~ *bold* _italic_](expensify.com) ' +
        '[~strikethrough~ *bold* _italic_ test.com](expensify.com) ' +
        '[~strikethrough~ *bold* _italic_ https://test.com](https://expensify.com) ' +
        '[https://www.text.com/_root_folder/1](https://www.text.com/_root_folder/1) ' +
        '[first](https://www.expensify.com/_devportal/tools/logSearch/#query=request_id:(%22Ufjjim%22)+AND+timestamp:[2021-01-08T03:48:10.389Z+TO+2021-01-08T05:48:10.389Z]&index=logs_expensify-008878) ' +
        '[first no https://](www.expensify.com/_devportal/tools/logSearch/#query=request_id:(%22Ufjjim%22)+AND+timestamp:[2021-01-08T03:48:10.389Z+TO+2021-01-08T05:48:10.389Z]&index=logs_expensify-008878) ' +
        '[second](http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled) ' +
        '[second no http://](necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled) ' +
        '[third](https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash) ' +
        '[third no https://](github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash) ' +
        '[link `[inside another link](https://google.com)`](https://google.com) ' +
        '[link with an @ in it](https://google.com) ' +
        '[link with [brackets] inside of it](https://google.com) ' +
        '[link with smart quotes ‘’“”](https://google.com) ' +
        '[link with someone@expensify.com email in it](https://google.com)' +
        '[Localhost](http://a:3030)';
    const resultString =
        'Testing ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><del>strikethrough</del> <strong>bold</strong> <em>italic</em></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><del>strikethrough</del> <strong>bold</strong> <em>italic</em> test.com</a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><del>strikethrough</del> <strong>bold</strong> <em>italic</em> https://test.com</a> ' +
        '<a href="https://www.text.com/_root_folder/1" target="_blank" rel="noreferrer noopener">https://www.text.com/_root_folder/1</a> ' +
        '<a href="https://www.expensify.com/_devportal/tools/logSearch/#query=request_id:(%22Ufjjim%22)+AND+timestamp:[2021-01-08T03:48:10.389Z+TO+2021-01-08T05:48:10.389Z]&amp;index=logs_expensify-008878" target="_blank" rel="noreferrer noopener">first</a> ' +
        '<a href="https://www.expensify.com/_devportal/tools/logSearch/#query=request_id:(%22Ufjjim%22)+AND+timestamp:[2021-01-08T03:48:10.389Z+TO+2021-01-08T05:48:10.389Z]&amp;index=logs_expensify-008878" target="_blank" rel="noreferrer noopener">first no https://</a> ' +
        '<a href="http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled" target="_blank" rel="noreferrer noopener">second</a> ' +
        '<a href="https://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled" target="_blank" rel="noreferrer noopener">second no http://</a> ' +
        '<a href="https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash" target="_blank" rel="noreferrer noopener">third</a> ' +
        '<a href="https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash" target="_blank" rel="noreferrer noopener">third no https://</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">link <code>[inside another link](https://google.com)</code></a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">link with an @ in it</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">link with [brackets] inside of it</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">link with smart quotes ‘’“”</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">link with someone@expensify.com email in it</a>' +
        '<a href="http://a:3030" target="_blank" rel="noreferrer noopener">Localhost</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

// HTML encoded strings unaffected by parser
test('Test HTML encoded strings', () => {
    const rawHTMLTestStartString = '<em>This is</em> a <strong>test</strong>. None of <h1>these strings</h1> should display <del>as</del> <div>HTML</div>.';
    const rawHTMLTestReplacedString =
        '&lt;em&gt;This is&lt;/em&gt; a &lt;strong&gt;test&lt;/strong&gt;. None of &lt;h1&gt;these strings&lt;/h1&gt; should display &lt;del&gt;as&lt;/del&gt; &lt;div&gt;HTML&lt;/div&gt;.';
    expect(parser.replace(rawHTMLTestStartString)).toBe(rawHTMLTestReplacedString);
});

// New lines characters \n or \r\n were successfully replaced with <br>
test('Test newline markdown replacement', () => {
    let newLineTestStartString = 'This sentence has a newline \n Yep just had one \n Oh there it is another one';
    let newLineReplacedString = 'This sentence has a newline <br /> Yep just had one <br /> Oh there it is another one';
    expect(parser.replace(newLineTestStartString)).toBe(newLineReplacedString);

    newLineTestStartString = 'This sentence has a windows-style newline \r\n Yep just had one \r\n Oh there it is another one';
    newLineReplacedString = 'This sentence has a windows-style newline <br /> Yep just had one <br /> Oh there it is another one';
    expect(parser.replace(newLineTestStartString)).toBe(newLineReplacedString);
});

// Period replacement test
test('Test period replacements', () => {
    const periodTestStartString = 'This test ensures that words with trailing... periods.. are. not converted to links.';
    expect(parser.replace(periodTestStartString)).toBe(periodTestStartString);
});

test('Test code fencing', () => {
    const codeFenceExampleMarkdown = "```\nconst javaScript = 'javaScript'\n```";
    expect(parser.replace(codeFenceExampleMarkdown)).toBe('<pre>const&#32;javaScript&#32;=&#32;&#x27;javaScript&#x27;<br /></pre>');
});

test('Test code fencing with shouldEscapeText set to false', () => {
    const codeFenceExampleMarkdown = "```\nconst javaScript = 'javaScript'\n```";
    expect(parser.replace(codeFenceExampleMarkdown, {shouldEscapeText: false})).toBe("<pre>const&#32;javaScript&#32;=&#32;'javaScript'<br /></pre>");
});

test('Test code fencing with spaces and new lines', () => {
    let codeFenceExample = "```\nconst javaScript = 'javaScript'\n    const php = 'php'\n```";
    expect(parser.replace(codeFenceExample)).toBe('<pre>const&#32;javaScript&#32;=&#32;&#x27;javaScript&#x27;<br />&#32;&#32;&#32;&#32;const&#32;php&#32;=&#32;&#x27;php&#x27;<br /></pre>');

    codeFenceExample = "```\nconst javaScript = 'javaScript'\n    const php = 'php'\n```";
    expect(parser.replace(codeFenceExample, {shouldEscapeText: false})).toBe(
        "<pre>const&#32;javaScript&#32;=&#32;'javaScript'<br />&#32;&#32;&#32;&#32;const&#32;php&#32;=&#32;'php'<br /></pre>",
    );

    codeFenceExample = '```\n\n# test\n\n```';
    expect(parser.replace(codeFenceExample)).toBe('<pre><br />#&#32;test<br /><br /></pre>');

    codeFenceExample = '```\n\n# test\n\n```';
    expect(parser.replace(codeFenceExample, {shouldEscapeText: false})).toBe('<pre><br />#&#32;test<br /><br /></pre>');

    codeFenceExample = '```\n\n\n# test\n\n```';
    expect(parser.replace(codeFenceExample)).toBe('<pre><br /><br />#&#32;test<br /><br /></pre>');

    codeFenceExample = '```\r\n# test\r\n```';
    expect(parser.replace(codeFenceExample)).toBe('<pre>#&#32;test<br /></pre>');

    codeFenceExample = '```   \r\n# test\r\n```';
    expect(parser.replace(codeFenceExample)).toBe('&#x60;&#x60;&#x60;   <br /><h1>test</h1>&#x60;&#x60;&#x60;');

    codeFenceExample = '```test\r\n# test\r\n```';
    expect(parser.replace(codeFenceExample)).toBe('&#x60;&#x60;&#x60;test<br /><h1>test</h1>&#x60;&#x60;&#x60;');

    codeFenceExample = '```\r\n\r\n# test\r\n\r\n```';
    expect(parser.replace(codeFenceExample)).toBe('<pre><br />#&#32;test<br /><br /></pre>');

    codeFenceExample = '```\r\n\r\n\r\n# test\r\n\r\n```';
    expect(parser.replace(codeFenceExample)).toBe('<pre><br /><br />#&#32;test<br /><br /></pre>');
});

test('Test inline code blocks', () => {
    const inlineCodeStartString = 'My favorite language is `JavaScript`. How about you?';
    expect(parser.replace(inlineCodeStartString)).toBe('My favorite language is <code>JavaScript</code>. How about you?');
});

test('Test inline code blocks with shouldEscapeText set to false', () => {
    const inlineCodeStartString = 'My favorite language is `JavaScript`. How about you?';
    expect(parser.replace(inlineCodeStartString, {shouldEscapeText: false})).toBe('My favorite language is <code>JavaScript</code>. How about you?');
});

test('Test double backticks', () => {
    const testString = 'My favorite language is ``JavaScript``. How about you?';
    expect(parser.replace(testString)).toBe('My favorite language is &#x60;&#x60;JavaScript&#x60;&#x60;. How about you?');
});

test('Test inline code blocks with triple backticks', () => {
    const inlineCodeStartString = 'My favorite language is ```JavaScript```. How about you?';
    expect(parser.replace(inlineCodeStartString)).toBe('My favorite language is &#x60;&#x60;<code>JavaScript</code>&#x60;&#x60;. How about you?');
});

test('Test multiple inline codes in one line', () => {
    const inlineCodeStartString = 'My favorite language is `JavaScript`. How about you? I also like `Python`.';
    expect(parser.replace(inlineCodeStartString)).toBe('My favorite language is <code>JavaScript</code>. How about you? I also like <code>Python</code>.');
});

test('Test multiple inline codes in one line with shouldEscapeText set to false', () => {
    const inlineCodeStartString = 'My favorite language is `JavaScript`. How about you? I also like `Python`.';
    expect(parser.replace(inlineCodeStartString, {shouldEscapeText: false})).toBe('My favorite language is <code>JavaScript</code>. How about you? I also like <code>Python</code>.');
});

test('Test triple backticks', () => {
    const testString = '```';
    expect(parser.replace(testString)).toBe('&#x60;&#x60;&#x60;');
});

test('Test multiple backtick symbols', () => {
    const testString = '``````';
    expect(parser.replace(testString)).toBe('&#x60;&#x60;&#x60;&#x60;&#x60;&#x60;');
});

test('Test inline code blocks with ExpensiMark syntax inside', () => {
    const inlineCodeStartString = '`This is how you can write ~strikethrough~, *bold*, and _italics_`';
    expect(parser.replace(inlineCodeStartString)).toBe('<code>This is how you can write ~strikethrough~, *bold*, and _italics_</code>');
});

test('Test inline code blocks inside ExpensiMark', () => {
    const testString = '_`test`_' + '*`test`*' + '~`test`~';
    const resultString = '<em><code>test</code></em>' + '<strong><code>test</code></strong>' + '<del><code>test</code></del>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test words enclosed in double backticks', () => {
    const testString = '``JavaScript``';
    expect(parser.replace(testString)).toBe('&#x60;&#x60;JavaScript&#x60;&#x60;');
});

test('Test code fencing with ExpensiMark syntax inside', () => {
    const codeFenceExample = '```\nThis is how you can write ~strikethrough~, *bold*, _italics_, and [links](https://www.expensify.com)\n```';
    expect(parser.replace(codeFenceExample)).toBe(
        '<pre>This&#32;is&#32;how&#32;you&#32;can&#32;write&#32;~strikethrough~,&#32;*bold*,&#32;_italics_,&#32;and&#32;[links](https://www.expensify.com)<br /></pre>',
    );
});

test('Test code fencing with ExpensiMark syntax inside and shouldEscapeText set to false', () => {
    const codeFenceExample = '```\nThis is how you can write ~strikethrough~, *bold*, _italics_, and [links](https://www.expensify.com)\n```';
    expect(parser.replace(codeFenceExample, {shouldEscapeText: false})).toBe(
        '<pre>This&#32;is&#32;how&#32;you&#32;can&#32;write&#32;~strikethrough~,&#32;*bold*,&#32;_italics_,&#32;and&#32;[links](https://www.expensify.com)<br /></pre>',
    );
});

test('Test code fencing with ExpensiMark syntax outside', () => {
    let codeFenceExample = '# Test1 ```\ncode\n``` Test2';
    expect(parser.replace(codeFenceExample)).toBe('<h1>Test1 &#x60;&#x60;&#x60;</h1>code<br />&#x60;&#x60;&#x60; Test2');

    codeFenceExample = '*Test1\n```\ncode\n```\nTest2*';
    expect(parser.replace(codeFenceExample)).toBe('*Test1<br /><pre>code<br /></pre>Test2*');
    expect(parser.replace(codeFenceExample, {shouldKeepRawInput: true})).toBe('*Test1\n<pre>\ncode\n</pre>\nTest2*');

    codeFenceExample = '_Test1\n```\ncode\n```\nTest2_';
    expect(parser.replace(codeFenceExample)).toBe('_Test1<br /><pre>code<br /></pre>Test2_');
    expect(parser.replace(codeFenceExample, {shouldKeepRawInput: true})).toBe('_Test1\n<pre>\ncode\n</pre>\nTest2_');

    codeFenceExample = '~Test1\n```\ncode\n```\nTest2~';
    expect(parser.replace(codeFenceExample)).toBe('~Test1<br /><pre>code<br /></pre>Test2~');
    expect(parser.replace(codeFenceExample, {shouldKeepRawInput: true})).toBe('~Test1\n<pre>\ncode\n</pre>\nTest2~');

    codeFenceExample = '[\n```\ncode\n```\n](google.com)';
    expect(parser.replace(codeFenceExample)).toBe('[<br /><pre>code<br /></pre>](<a href="https://google.com" target="_blank" rel="noreferrer noopener">google.com</a>)');
    expect(parser.replace(codeFenceExample, {shouldKeepRawInput: true})).toBe(
        '[\n<pre>\ncode\n</pre>\n](<a href="https://google.com" data-raw-href="google.com" data-link-variant="auto" target="_blank" rel="noreferrer noopener">google.com</a>)',
    );
});

test('Test code fencing with additional backticks inside', () => {
    let nestedBackticks = '```\n`test`\n```';
    expect(parser.replace(nestedBackticks)).toBe('<pre>&#x60;test&#x60;<br /></pre>');

    nestedBackticks = '```\n`\ntest\n`\n```';
    expect(parser.replace(nestedBackticks)).toBe('<pre>&#x60;<br />test<br />&#x60;<br /></pre>');

    nestedBackticks = '```\n``\n```';
    expect(parser.replace(nestedBackticks)).toBe('<pre>&#x60;&#x60;<br /></pre>');

    nestedBackticks = '```\n`\n`\n```';
    expect(parser.replace(nestedBackticks)).toBe('<pre>&#x60;<br />&#x60;<br /></pre>');

    nestedBackticks = '```\n`This is how you can write ~strikethrough~, *bold*, _italics_, and [links](https://www.expensify.com)`\n```';
    expect(parser.replace(nestedBackticks)).toBe(
        '<pre>&#x60;This&#32;is&#32;how&#32;you&#32;can&#32;write&#32;~strikethrough~,&#32;*bold*,&#32;_italics_,&#32;and&#32;[links](https://www.expensify.com)&#x60;<br /></pre>',
    );

    nestedBackticks = '```\n`test`👋\n```';
    expect(parser.replace(nestedBackticks)).toBe('<pre>&#x60;test&#x60;<emoji>👋</emoji><br /></pre>');
});

test('Test combination replacements', () => {
    const urlTestStartString =
        '<em>Here</em> is a _combination test_ that <marquee>sees</marquee> if ~https://www.example.com~ https://otherexample.com links get rendered first followed by *other markup* or if _*two work together*_ as well. This sentence also has a newline \n Yep just had one.';
    const urlTestReplacedString =
        '&lt;em&gt;Here&lt;/em&gt; is a <em>combination test</em> that &lt;marquee&gt;sees&lt;/marquee&gt; if <del><a href="https://www.example.com" target="_blank" rel="noreferrer noopener">https://www.example.com</a></del> <a href="https://otherexample.com"' +
        ' target="_blank" rel="noreferrer noopener">https://otherexample.com</a> links get rendered first followed by <strong>other markup</strong> or if <em><strong>two work together</strong></em> as well. This sentence also has a newline <br /> Yep just had one.';
    expect(parser.replace(urlTestStartString)).toBe(urlTestReplacedString);
});

test('Test wrapped URLs', () => {
    const wrappedUrlTestStartString = '~https://www.example.com~ _http://www.test.com_ *http://www.asdf.com/_test*';
    const wrappedUrlTestReplacedString =
        '<del><a href="https://www.example.com" target="_blank" rel="noreferrer noopener">https://www.example.com</a></del> <em><a href="http://www.test.com" target="_blank" rel="noreferrer noopener">http://www.test.com</a></em>' +
        ' <strong><a href="http://www.asdf.com/_test" target="_blank" rel="noreferrer noopener">http://www.asdf.com/_test</a></strong>';
    expect(parser.replace(wrappedUrlTestStartString)).toBe(wrappedUrlTestReplacedString);
});

describe('Test long input candidate parsing', () => {
    const anchor = (url, label = url) => `<a href="${/^(?:https?|ftps?):\/\//i.test(url) ? url : `https://${url}`}" target="_blank" rel="noreferrer noopener">${label}</a>`;
    const invalidUrlSuffixesWithNestedDomain = [
        '/path/example.org',
        '?next=example.org',
        '#example.org',
        ':1/path/example.org',
        ':8080?next=example.org',
        ':65535#example.org',
        '/path(a)example.org',
        '/path/(example.org)',
        '/path/http://example.org',
    ];

    test('autolinks a domain with the maximum hostname label length without parsing the full input as a URL', () => {
        // Given a valid 63-character hostname label after a long plain-text prefix.
        const domain = `${'a'.repeat(63)}.com`;
        const prefix = 'a'.repeat(14500);

        // When ExpensiMark parses the complete message.
        const result = parser.replace(`${prefix} ${domain}`);

        // Then it autolinks the valid domain without treating the long prefix as part of the URL.
        expect(result).toBe(`${prefix} ${anchor(domain)}`);
    });

    test('does not autolink bare domains whose hostname label exceeds 63 characters', () => {
        // Given domains at and above the DNS hostname-label limit, including the long value from the reported composer issue.
        const validUrl = `${'a'.repeat(63)}.com`;
        const invalidUrl = `${'a'.repeat(64)}.com`;
        const reportedInvalidUrl = `${'a'.repeat(8496)}.com`;
        const repeatedDots = `${'a.'.repeat(4499)}a`;

        // When ExpensiMark parses each value.
        const validResult = parser.replace(validUrl);
        const invalidResult = parser.replace(invalidUrl);
        const reportedInvalidResult = parser.replace(reportedInvalidUrl);
        const repeatedDotsResult = parser.replace(repeatedDots);

        // Then it links only the domain whose labels are valid and leaves oversized or unknown domains as plain text.
        expect(validResult).toBe(anchor(validUrl));
        expect(invalidResult).toBe(invalidUrl);
        expect(reportedInvalidResult).toBe(reportedInvalidUrl);
        expect(repeatedDotsResult).toBe(repeatedDots);
    });

    test('does not autolink a long protocol hostname whose label exceeds the limit', () => {
        // Given a protocol URL whose single hostname label is close to the App parser limit.
        const input = `https://${'a'.repeat(9960)}.com`;

        // When ExpensiMark parses the invalid URL candidate.
        const result = parser.replace(input);

        // Then it leaves the complete candidate plain without sending the oversized hostname to URL matching.
        expect(result).toBe(input);
    });

    test('skips URL matching for a long protocol hostname whose label exceeds the limit', () => {
        // Given an oversized protocol hostname and a URL matcher that records when it runs.
        const input = `https://${'a'.repeat(9960)}.com`;
        const urlRegex = /example/g;
        const urlRegexExecSpy = jest.spyOn(urlRegex, 'exec');

        // When the candidate scanner processes the invalid URL.
        const result = parser.modifyTextForUrlLinks(urlRegex, input, jest.fn(), true);

        // Then it leaves the input unchanged and rejects it before running the URL matcher.
        expect(result).toBe(input);
        expect(urlRegexExecSpy).not.toHaveBeenCalled();
    });

    test.each([
        ['path', '/'],
        ['query', '?next='],
        ['fragment', '#'],
    ])('keeps scanning work linear for URLs with repeated domains in the %s', (_name, suffixStart) => {
        // Given valid bare and protocol URLs with domain-looking text throughout their suffixes.
        for (const baseUrl of ['example.com', 'https://example.com']) {
            const parseAndCountCharacterReads = (repetitions) => {
                const input = `${baseUrl}${suffixStart}${'a.com/'.repeat(repetitions)}`;
                const characterReadSpy = jest.spyOn(String.prototype, 'charCodeAt');
                try {
                    const result = parser.replace(input, {shouldKeepRawInput: true});
                    return {input, result, characterReads: characterReadSpy.mock.calls.length};
                } finally {
                    characterReadSpy.mockRestore();
                }
            };

            // When the composer parser receives twice as many domain-looking suffix segments.
            const shorter = parseAndCountCharacterReads(50);
            const longer = parseAndCountCharacterReads(100);

            // Then the complete URL remains linked and scanning grows below the roughly fourfold increase caused by repeated suffix scans.
            const href = baseUrl.startsWith('https://') ? longer.input : `https://${longer.input}`;
            expect(longer.result).toBe(`<a href="${href}" data-raw-href="${longer.input}" data-link-variant="auto" target="_blank" rel="noreferrer noopener">${longer.input}</a>`);
            expect(longer.characterReads).toBeLessThan(shorter.characterReads * 3);
        }
    });

    test.each([';', '|', ')'])('still rejects an invalid URL after a valid URL path ending at "%s"', (separator) => {
        // Given a valid dotted path followed by a separate oversized URL without intervening whitespace.
        const validUrl = 'https://example.com/a.com/a.co/';
        const invalidUrl = `https://${'a'.repeat(64)}.com/path/example.org`;
        const input = `${validUrl}${separator}${invalidUrl}`;
        const rawHtmlPrefix = '<span>x</span> ';

        // When candidate scanning and raw-HTML parsing inspect the same neighboring URLs.
        const candidateScanningResult = parser.replace(input);
        const fullTextResult = parser.replace(`${rawHtmlPrefix}${input}`, {shouldEscapeText: false});

        // Then skipping the valid suffix still leaves the next invalid URL completely plain.
        const expected = `${anchor(validUrl)}${separator}${invalidUrl}`;
        expect(candidateScanningResult).toBe(expected);
        expect(fullTextResult).toBe(`${rawHtmlPrefix}${expected}`);
    });

    test.each([
        ['a valid hyphenated label', 'valid-label', true],
        ['a leading hyphen', '-invalid', false],
        ['an oversized label', 'a'.repeat(64), false],
    ])('keeps URL parsing paths aligned for %s', (_name, label, shouldLink) => {
        // Given the same hostname label in escaped text and alongside raw HTML.
        const url = `https://${label}.local`;
        const rawHtmlPrefix = '<span>x</span> ';
        const expectedUrl = shouldLink ? anchor(url) : url;

        // When ExpensiMark parses it through candidate scanning and full-text URL matching.
        const candidateScanningResult = parser.replace(url);
        const fullTextResult = parser.replace(`${rawHtmlPrefix}${url}`, {shouldEscapeText: false});

        // Then both parsing paths apply the same hostname-label rules.
        expect(candidateScanningResult).toBe(expectedUrl);
        expect(fullTextResult).toBe(`${rawHtmlPrefix}${expectedUrl}`);
    });

    test.each([
        ['bare domain', (hostname) => `${hostname}.example.com`],
        ['protocol URL', (hostname) => `https://${hostname}-valid.com`],
        ['protocol URL with a valid prefix', (hostname) => `https://valid-${hostname}.com`],
        ['labeled link', (hostname) => `[label](https://${hostname}-valid.com)`],
        ['image', (hostname) => `![alt](https://${hostname}-valid.com/image.png)`],
        ['video', (hostname) => `![video](https://${hostname}-valid.com/video.mp4)`],
    ])('does not autolink a valid suffix inside an invalid %s', (_name, createInput) => {
        // Given URL-based text containing an oversized hostname label before a valid-looking suffix.
        const input = createInput('a'.repeat(64));

        // When ExpensiMark parses the complete input.
        const result = parser.replace(input);

        // Then it leaves the whole invalid value unchanged instead of linking only its valid suffix.
        expect(result).toBe(input);
    });

    test.each([
        ['see --example.com', `see --${anchor('example.com')}`],
        ['see .example.com', `see .${anchor('example.com')}`],
        ['use *.example.com', `use *.${anchor('example.com')}`],
        ['foo-.example.com', `foo-.${anchor('example.com')}`],
        ['foo.-valid.com', `foo.-${anchor('valid.com')}`],
        ['foo.--valid.com', `foo.--${anchor('valid.com')}`],
        ['--valid.com', `--${anchor('valid.com')}`],
        ['(.example.com)', `(.${anchor('example.com')})`],
        ['日本.example.com', `日本.${anchor('example.com')}`],
        ['example.com.-valid.org', `${anchor('example.com')}.-${anchor('valid.org')}`],
        ['https://example.com-.valid.org', `${anchor('https://example.com')}-.${anchor('valid.org')}`],
        ['https://foo.-bar.com/path/example.org;valid.org', `${anchor('https://foo')}.-${anchor('bar.com/path/example.org')};${anchor('valid.org')}`],
        ['https://-bar.com/path/example.org;valid.org', `https://-${anchor('bar.com/path/example.org')};${anchor('valid.org')}`],
    ])('autolinks a valid domain after leading punctuation in %s', (input, expected) => {
        // Given a valid domain after punctuation, prose, or another URL.

        // When candidate scanning and raw-HTML parsing inspect the same domain boundary.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then both paths link the valid domain and leave its leading punctuation plain.
        expect(result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
    });

    test('keeps a standalone boundary hyphen outside a maximum-length hostname label', () => {
        // Given a valid 63-character hostname label preceded by a standalone punctuation hyphen.
        const domain = `${'a'.repeat(63)}.com`;
        const input = `-${domain}`;

        // When ExpensiMark parses the domain.
        const result = parser.replace(input);

        // Then it preserves the hyphen and autolinks the valid hostname after it.
        expect(result).toBe(`-${anchor(domain)}`);
    });

    test('keeps long punctuation before and between domains out of URL matching', () => {
        // Given long punctuation runs around valid domains and a URL matcher that records its input.
        const punctuation = '-'.repeat(4500);
        const input = `${punctuation}example.com.${punctuation}valid.org`;
        const urlRegex = /not-matched/g;
        const urlRegexExecSpy = jest.spyOn(urlRegex, 'exec');

        // When the candidate scanner passes recovered domains to the URL matcher.
        const result = parser.modifyTextForUrlLinks(urlRegex, input, jest.fn(), true);

        // Then only the domains reach URL matching, avoiding repeated regex searches across the long gaps.
        expect(result).toBe(input);
        expect(urlRegexExecSpy.mock.calls.map(([candidate]) => candidate)).toEqual(['example.com', 'valid.org']);
    });

    test('still autolinks a separate valid domain after an invalid hostname', () => {
        // Given an invalid hostname followed by a separate valid domain.
        const invalidHostname = `${'a'.repeat(64)}.example.com`;
        const validDomain = 'valid.com';
        const input = `${invalidHostname} ${validDomain}`;

        // When ExpensiMark parses both values.
        const result = parser.replace(input);

        // Then it leaves the invalid hostname plain and autolinks only the separate valid domain.
        expect(result).toBe(`${invalidHostname} ${anchor(validDomain)}`);
    });

    test.each([
        ['protocol URL followed by repeated dots', 'https://example.com', '..nonsense'],
        ['protocol URL followed by several dots', 'https://example.com', '...next'],
        ['protocol URL followed by a dot and hyphen', 'https://example.com', '.-nonsense'],
        ['protocol URL followed by a hyphen and dot', 'https://example.com', '-.nonsense'],
        ['bare URL followed by repeated dots', 'example.com', '..nonsense'],
        ['bare URL followed by several dots', 'example.com', '...next'],
        ['bare URL followed by a dot and hyphen', 'example.com', '.-nonsense'],
        ['bare URL followed by a hyphen and dot', 'example.com', '-.nonsense'],
        ['protocol URL followed by long text after repeated dots', 'https://example.com', `..${'a'.repeat(300)}`],
        ['bare URL followed by long text after repeated dots', 'example.com', `..${'a'.repeat(300)}`],
        ['protocol URL followed by an oversized malformed label', 'https://example.com', `.-${'a'.repeat(63)}`],
        ['bare URL followed by an oversized malformed label', 'example.com', `.-${'a'.repeat(63)}`],
        ['protocol URL followed by long text after a trailing hyphen', 'https://example.com', `-.${'a'.repeat(300)}`],
        ['bare URL followed by long text after a trailing hyphen', 'example.com', `-.${'a'.repeat(300)}`],
        ['maximum-length protocol hostname followed by repeated dots', `https://${'a.'.repeat(125)}com`, '..nonsense'],
        ['maximum-length bare hostname followed by repeated dots', `${'a.'.repeat(125)}com`, '..nonsense'],
    ])('still autolinks a valid %s', (_name, validUrl, continuation) => {
        // Given a valid URL followed without whitespace by punctuation that cannot form another hostname label.
        const input = `${validUrl}${continuation}`;

        // When ExpensiMark parses the complete hostname-shaped run through candidate scanning and full-text matching.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then it links the valid URL and leaves only the malformed continuation as plain text.
        expect(result).toBe(`${anchor(validUrl)}${continuation}`);
        expect(rawHtmlResult).toBe(`<span>x</span> ${anchor(validUrl)}${continuation}`);
    });

    test.each([
        ['I checked..google.com', `I checked..${anchor('google.com')}`],
        ['I checked...google.com', `I checked...${anchor('google.com')}`],
        ['wait..google.com', `wait..${anchor('google.com')}`],
        ['a..b.com', `a..${anchor('b.com')}`],
        ['example.com..google.com', `${anchor('example.com')}..${anchor('google.com')}`],
        ['https://foo..bar.com/path/example.org;valid.org', `${anchor('https://foo')}..${anchor('bar.com/path/example.org')};${anchor('valid.org')}`],
        ['google.com..nonsense..valid.org', `${anchor('google.com')}..nonsense..${anchor('valid.org')}`],
        ['wait..google.com..nonsense/path/example.org', `wait..${anchor('google.com')}..nonsense/path/example.org`],
    ])('autolinks valid domains after repeated dots in %s', (input, expected) => {
        // Given prose or another URL separated from a valid domain by repeated dots.

        // When ExpensiMark parses the text through candidate scanning and full-text matching.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then each separate domain links without including the dots or linking inside a malformed URL suffix.
        expect(result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
    });

    test.each([
        ['My email...john.dev@example.com', 'john.dev@example.com', 'My email...'],
        ['wait..name.co@example.org', 'name.co@example.org', 'wait..'],
        ['example.com..b.com@valid.net', 'b.com@valid.net', `${anchor('example.com')}..`],
        ['https://example.com..valid.org@user.net', 'valid.org@user.net', `${anchor('https://example.com')}..`],
    ])('keeps the complete email linked after repeated dots in %s', (input, email, expectedPrefix) => {
        // Given an email whose local part looks like a domain after prose or another URL.
        const suffix = '/path/example.org';

        // When candidate scanning, live Markdown, and raw-HTML parsing inspect the email and a later URL.
        const result = parser.replace(`${input}${suffix}`);
        const rawInputResult = parser.replace(`${input}${suffix}`, {shouldKeepRawInput: true});
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}${suffix}`, {shouldEscapeText: false});

        // Then the whole email stays in one mailto link and the separate URL still links.
        const expected = `${expectedPrefix}<a href="mailto:${email}">${email}</a>/path/${anchor('example.org')}`;
        expect(result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
        expect(rawInputResult).toContain(`<a href="mailto:${email}" data-raw-href="${email}" data-link-variant="auto">${email}</a>`);
    });

    test.each([
        ['a 63-character label', `${'a'.repeat(63)}.com`, true],
        ['a 64-character label', `${'a'.repeat(64)}.com`, false],
        ['a 253-character hostname', `${'a.'.repeat(125)}com`, true],
        ['a 254-character hostname', `aa.${'a.'.repeat(124)}com`, false],
    ])('applies hostname limits to %s after repeated dots', (_name, hostname, shouldLink) => {
        // Given a hostname at a DNS length boundary after repeated dots, with another domain in its path.
        const url = `${hostname}/path/example.org`;
        const input = `wait..${url}`;
        const expected = `wait..${shouldLink ? anchor(url) : url}`;

        // When ExpensiMark parses it through candidate scanning and full-text matching.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then only a valid hostname links, and an invalid hostname's path cannot create a partial link.
        expect(result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
    });

    test.each([
        ['..', ''],
        [',', ''],
        [';', ''],
        ['|', ''],
        [')', ''],
        [',', 'https://'],
        [';', 'https://'],
        ['|', 'https://'],
        [')', 'https://'],
    ])('keeps scanning work linear for URLs separated by "%s" with protocol "%s"', (separator, protocol) => {
        // Given many URLs separated by punctuation without whitespace.
        const firstUrl = `${protocol}a.com`;
        const lastUrl = `${protocol}b.com`;
        const parseAndCountCharacterReads = (repetitions) => {
            const input = `${`${firstUrl}${separator}`.repeat(repetitions)}${lastUrl}`;
            const characterReadSpy = jest.spyOn(String.prototype, 'charCodeAt');
            try {
                const result = parser.replace(input);
                return {input, result, characterReads: characterReadSpy.mock.calls.length};
            } finally {
                characterReadSpy.mockRestore();
            }
        };

        // When the input contains twice as many separate URLs.
        const shorter = parseAndCountCharacterReads(50);
        const longer = parseAndCountCharacterReads(100);
        const rawHtmlResult = parser.replace(`<span>x</span> ${longer.input}`, {shouldEscapeText: false});

        // Then both parsing paths link every URL, and scanning grows below the roughly fourfold increase caused by rescanning the remaining text.
        const expected = `${`${anchor(firstUrl)}${separator}`.repeat(100)}${anchor(lastUrl)}`;
        expect(longer.result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
        expect(longer.characterReads).toBeLessThan(shorter.characterReads * 3);
    });

    test.each([
        ['https://example.com', '..', 'http://', true],
        ['example.com', '..', 'https://', true],
        ['https://example.com', '.-', 'ftp://', true],
        ['example.com', '-.', 'ftps://', true],
        ['https://example.com', '..nonsense-', 'HTTP://', true],
        ['https://example.com', '..nonsense', 'http://', true],
        [`https://${'a'.repeat(64)}.com`, '..', 'http://', false],
    ])('preserves a separate URL after %s%s with protocol %s', (firstUrl, continuation, protocol, shouldLinkFirstUrl) => {
        // Given a malformed hostname continuation followed immediately by a separate protocol URL.
        const validUrl = `${protocol}valid.org/path`;
        const input = `${firstUrl}${continuation}${validUrl}`;
        const firstResult = shouldLinkFirstUrl ? anchor(firstUrl) : firstUrl;

        // When ExpensiMark parses both URLs through candidate scanning and full-text matching.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then the next URL keeps its complete protocol instead of being skipped or linked as a bare domain.
        const expected = `${firstResult}${continuation}${anchor(`${protocol.toLowerCase()}valid.org/path`, validUrl)}`;
        expect(result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
    });

    test.each([
        ['https://example.com..nonsense', 'https://example.com', '/path'],
        ['example.com.-nonsense', 'example.com', '/path/example.org'],
        ['https://example.com-.nonsense', 'https://example.com', '?next=example.org'],
        ['example.com..nonsense', 'example.com', '#example.org'],
        [`https://${'a'.repeat(64)}.com`, undefined, '/path/example.org'],
        [`${'a'.repeat(64)}.com`, undefined, '/path(a)'],
    ])('links a separate domain after an unmatched parenthesis following %s', (invalidUrl, validPrefix, suffix) => {
        // Given an invalid URL range followed by an unmatched closing parenthesis and a separate valid domain.
        const validDomain = 'valid.org';
        const input = `${invalidUrl}${suffix})${validDomain}`;

        // When ExpensiMark parses the boundary through candidate scanning and full-text matching.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then the unmatched parenthesis ends the invalid range, so the separate domain remains linkable.
        const firstResult = validPrefix ? `${anchor(validPrefix)}${invalidUrl.slice(validPrefix.length)}` : invalidUrl;
        const expected = `${firstResult}${suffix})${anchor(validDomain)}`;
        expect(result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
    });

    test.each([
        ['sentence-like text', '.Thanks!'],
        ['hyphenated text', '-thanks'],
        ['text after repeated hyphens', '--next'],
    ])('preserves a bare URL before adjacent %s', (_name, continuation) => {
        // Given a bare URL followed without whitespace by text that is not part of its known TLD.
        const validUrl = 'example.com';
        const input = `${validUrl}${continuation}`;

        // When ExpensiMark parses the complete hostname-shaped run.
        const result = parser.replace(input);

        // Then it preserves the existing link for the known-TLD URL and leaves the adjacent text plain.
        expect(result).toBe(`${anchor(validUrl)}${continuation}`);
    });

    test.each([
        ['a sentence-like label', 'example.com.Thanks!'],
        ['a hyphenated label', 'example.com-thanks'],
        ['a label with repeated hyphens', 'example.com--next'],
    ])('preserves protocol URL parsing with %s', (_name, hostname) => {
        // Given a protocol URL whose complete hostname remains valid under the loose URL rules.
        const input = `https://${hostname}`;
        const trailingPunctuation = input.endsWith('!') ? '!' : '';
        const linkedUrl = trailingPunctuation ? input.slice(0, -1) : input;

        // When ExpensiMark parses the complete URL.
        const result = parser.replace(input);

        // Then it keeps linking the complete valid hostname rather than stopping at the earlier known TLD.
        expect(result).toBe(`${anchor(linkedUrl)}${trailingPunctuation}`);
    });

    test.each(['https://example.com', 'example.com'])('preserves a valid %s before a malformed raw-HTML URL continuation', (validUrl) => {
        // Given raw HTML followed by a valid URL, malformed hostname punctuation, a nested domain, and a separate valid domain.
        const continuation = '..nonsense/path/example.org';
        const separateDomain = 'valid.net';
        const input = `<span>x</span> ${validUrl}${continuation} ${separateDomain}`;

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it links the valid prefix and separate domain without linking the domain inside the malformed continuation.
        expect(result).toBe(`<span>x</span> ${anchor(validUrl)}${continuation} ${anchor(separateDomain)}`);
    });

    test.each([
        ['an oversized dot-separated label', `https://valid.${'a'.repeat(64)}.com`],
        ['an oversized hyphenated label', `https://valid-${'a'.repeat(64)}.com`],
        ['an oversized complete hostname', `https://valid.${'a.'.repeat(123)}com`],
    ])('does not autolink a valid prefix inside a raw-HTML URL with %s', (_name, invalidUrl) => {
        // Given raw HTML followed by an invalid URL and a separate valid domain.
        const validDomain = 'example.org';
        const input = `<span>x</span> ${invalidUrl} ${validDomain}`;

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it leaves the invalid URL plain and autolinks only the separate valid domain.
        expect(result).toBe(`<span>x</span> ${invalidUrl} ${anchor(validDomain)}`);
    });

    test.each([
        ['a path', `https://${'a'.repeat(64)}.com/path/example.org`],
        ['a query', `https://${'a'.repeat(64)}.com?next=example.org`],
        ['a fragment', `https://${'a'.repeat(64)}.com#example.org`],
        ['an oversized complete hostname', `https://aa.${'a.'.repeat(124)}com/path/example.org`],
    ])('does not autolink a domain in %s of an oversized raw-HTML URL', (_name, invalidUrl) => {
        // Given an invitation heading that generates HTML, followed by an oversized URL and a separate valid domain.
        const validDomain = 'valid.net';
        const input = `# Invitation\n\n${invalidUrl} ${validDomain}`;

        // When ExpensiMark parses the invitation without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then the oversized URL stays plain while the separate valid domain is still autolinked.
        expect(result).toBe(`<h1>Invitation</h1><br />${invalidUrl} ${anchor(validDomain)}`);
    });

    test('does not autolink inside an oversized raw-HTML URL after a separate URL without whitespace', () => {
        // Given a valid URL followed by an oversized URL in the same non-whitespace token.
        const validUrl = 'https://valid.com';
        const invalidUrl = `https://${'a'.repeat(64)}.com/path/example.org`;
        const input = `# Invitation\n\n${validUrl},${invalidUrl}`;

        // When ExpensiMark parses the invitation without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it autolinks the first URL without linking any part of the oversized URL.
        expect(result).toBe(`<h1>Invitation</h1><br />${anchor(validUrl)},${invalidUrl}`);
    });

    test('still autolinks a valid domain after an invalid protocol URL without whitespace', () => {
        // Given an invalid protocol URL followed by a comma and a separate valid domain.
        const invalidUrl = `https://${'a'.repeat(64)}.com`;
        const validDomain = 'example.org';
        const input = `${invalidUrl},${validDomain}`;

        // When ExpensiMark parses both values as one non-whitespace token.
        const result = parser.replace(input);

        // Then it leaves the invalid URL plain and autolinks the valid domain after the comma.
        expect(result).toBe(`${invalidUrl},${anchor(validDomain)}`);
    });

    test.each([
        ['https://', ','],
        ['https://', ';'],
        ['https://', '|'],
        ['https://', ')'],
        ['https://', ']'],
        ['https://', '}'],
        ['https://', '_'],
        ['http://', ','],
        ['ftp://', ','],
        ['ftps://', ','],
    ])('still autolinks a valid domain after malformed %s followed by "%s"', (protocol, separator) => {
        // Given a protocol without a hostname, followed by a URL boundary and a separate valid domain.
        const validDomain = 'valid.org';
        const input = `${protocol}${separator}${validDomain}`;

        // When ExpensiMark parses the complete non-whitespace token.
        const result = parser.replace(input);

        // Then it leaves the malformed protocol plain and autolinks the separate valid domain.
        expect(result).toBe(`${protocol}${separator}${anchor(validDomain)}`);
    });

    test.each([
        ['https://invalid-.local', 'https://invalid'],
        ['https://local.url..nonsense', 'https://local.url'],
        ['http://localhost..nonsense', 'http://localhost'],
        ['https://example.internal.-nonsense', 'https://example.internal'],
        ['https://example.internal-.nonsense', 'https://example.internal'],
    ])('preserves valid prefixes and separate URLs when parsing %s', (invalidUrl, validPrefix) => {
        // Given malformed hostname punctuation before a path containing another domain and a separate URL after a semicolon.
        const validDomain = 'valid.org';
        const suffix = '/path/example.org';
        const input = `${invalidUrl}${suffix};${validDomain}`;
        const rawHtmlPrefix = '<span>x</span> ';

        // When ExpensiMark uses candidate scanning or full-text matching alongside unescaped HTML.
        const candidateScanningResult = parser.replace(input);
        const fullTextResult = parser.replace(`${rawHtmlPrefix}${input}`, {shouldEscapeText: false});

        // Then supported prefixes remain linked, connected invalid text stays plain, and the separate domain still links.
        const expectedUrl = validPrefix ? `${anchor(validPrefix)}${invalidUrl.slice(validPrefix.length)}` : invalidUrl;
        const expected = `${expectedUrl}${suffix};${anchor(validDomain)}`;
        expect(candidateScanningResult).toBe(expected);
        expect(fullTextResult).toBe(`${rawHtmlPrefix}${expected}`);
    });

    test.each(['https:///path/example.org', 'https://?next=example.org', 'https://#example.org'])('does not autolink a domain inside malformed URL %s', (invalidUrl) => {
        // Given a protocol without a hostname whose connected path, query, or fragment contains a domain.

        // When ExpensiMark parses the complete malformed URL.
        const result = parser.replace(invalidUrl);

        // Then it keeps the complete connected URL text plain instead of linking the nested domain.
        expect(result).toBe(invalidUrl);
    });

    test.each(invalidUrlSuffixesWithNestedDomain)('does not autolink a domain inside an invalid protocol URL suffix in %s', (suffix) => {
        // Given an invalid protocol hostname followed by a path, query, or fragment containing another domain, optionally after a valid port.
        const input = `https://${'a'.repeat(64)}.com${suffix}`;

        // When ExpensiMark parses the complete invalid URL through candidate scanning and full-text matching.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then it leaves the complete URL plain instead of linking a domain that still belongs to that URL.
        expect(result).toBe(input);
        expect(rawHtmlResult).toBe(`<span>x</span> ${input}`);
    });

    test.each(invalidUrlSuffixesWithNestedDomain)('does not autolink a domain inside an invalid bare URL suffix in %s', (suffix) => {
        // Given an invalid bare hostname followed by a path, query, or fragment containing another domain, optionally after a valid port.
        const input = `${'a'.repeat(64)}.com${suffix}`;

        // When ExpensiMark parses the complete invalid URL through candidate scanning and full-text matching.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then it leaves the complete URL plain instead of linking a domain that still belongs to that URL.
        expect(result).toBe(input);
        expect(rawHtmlResult).toBe(`<span>x</span> ${input}`);
    });

    test.each([
        ['labeled link', (url) => `[label](${url})`],
        ['image', (url) => `![alt](${url}/image.png)`],
        ['video', (url) => `![video](${url}/video.mp4)`],
    ])('does not autolink a domain inside an invalid bare URL used by a %s', (_name, createInput) => {
        // Given URL-based Markdown containing a domain in the path of an oversized bare hostname.
        const invalidUrl = `${'a'.repeat(64)}.com/path/example.org`;
        const input = createInput(invalidUrl);

        // When ExpensiMark parses the complete Markdown input.
        const result = parser.replace(input);

        // Then it leaves the complete value unchanged instead of linking the domain inside the invalid URL.
        expect(result).toBe(input);
    });

    test('does not autolink a domain inside an invalid bare URL when raw HTML disables candidate scanning', () => {
        // Given raw HTML followed by an oversized bare URL whose path contains another domain.
        const invalidUrl = `${'a'.repeat(64)}.com/path/example.org`;
        const validDomain = 'valid.net';
        const input = `<span>x</span> ${invalidUrl} ${validDomain}`;

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it keeps the invalid URL plain while still autolinking the separate valid domain.
        expect(result).toBe(`<span>x</span> ${invalidUrl} ${anchor(validDomain)}`);
    });

    test.each([
        ['bare URL', `${'a'.repeat(64)}.com`],
        ['protocol URL', `https://${'a'.repeat(64)}.com`],
    ])('still autolinks a valid domain after an invalid %s path', (_name, invalidUrl) => {
        // Given an oversized URL followed by a path boundary and a separate valid domain without whitespace.
        const validDomain = 'valid.org';
        const input = `${invalidUrl}/path;${validDomain}`;

        // When ExpensiMark parses the complete non-whitespace token.
        const result = parser.replace(input);

        // Then it keeps the invalid URL path plain and autolinks the domain after the URL boundary.
        expect(result).toBe(`${invalidUrl}/path;${anchor(validDomain)}`);
    });

    test('still autolinks a valid domain after an invalid raw-HTML URL path', () => {
        // Given raw HTML followed by an oversized URL path and a separate valid domain without whitespace.
        const invalidUrl = `https://${'a'.repeat(64)}.com/path`;
        const validDomain = 'valid.org';
        const input = `<span>x</span> ${invalidUrl};${validDomain}`;

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it keeps the invalid URL path plain and autolinks the domain after the URL boundary.
        expect(result).toBe(`<span>x</span> ${invalidUrl};${anchor(validDomain)}`);
    });

    test.each([
        ['an oversized label after a dot', 'google.com', `.${'b'.repeat(64)}`],
        ['an oversized label after a hyphen', 'example.com', `-${'b'.repeat(70)}`],
        ['an oversized hostname', `${'a.'.repeat(125)}com`, '.Thanks!'],
    ])('keeps the whole hostname plain with %s', (_name, hostname, continuation) => {
        // Given a known TLD inside a hostname whose label or complete length exceeds a DNS limit.
        for (const protocol of ['', 'https://']) {
            const validUrl = `${protocol}${hostname}`;
            const input = `${validUrl}${continuation}`;

            // When candidate scanning and raw-HTML parsing inspect the same continuation.
            const result = parser.replace(input);
            const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

            // Then neither path links a shorter hostname inside the invalid input.
            expect(result).toBe(input);
            expect(rawHtmlResult).toBe(`<span>x</span> ${input}`);
        }
    });

    test('keeps the entire oversized URL plain while linking a separate URL', () => {
        // Given an oversized hostname with an internal known TLD, a domain in its path, and a separate URL.
        const validUrl = `https://${'a.'.repeat(125)}com`;
        const continuation = '.Thanks/path/example.org;';
        const separateDomain = 'valid.net';
        const input = `${validUrl}${continuation}${separateDomain}`;

        // When both URL parsing paths inspect the hostname and its connected path.
        const result = parser.replace(input);
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then only the separate domain links, leaving the invalid hostname and its path plain.
        const expected = `${validUrl}${continuation}${anchor(separateDomain)}`;
        expect(result).toBe(expected);
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
    });

    test.each([
        ['an oversized label', `foo.com.${'a'.repeat(64)}.net`],
        ['an oversized hostname', `foo.com.${'a.'.repeat(122)}net`],
    ])('does not recover an internal TLD from %s', (_name, hostname) => {
        // Given a hostname with valid-looking domains on both sides of a DNS length violation.
        for (const protocol of ['', 'https://', 'ftp://']) {
            const input = `${protocol}${hostname}/path/example.org;valid.net`;

            // When candidate scanning, composer output, and raw HTML parse the invalid hostname.
            const result = parser.replace(input);
            const rawInputResult = parser.replace(input, {shouldKeepRawInput: true});
            const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

            // Then only the separate URL links, without recovering a prefix or a domain from the connected path.
            expect(result).toBe(`${protocol}${hostname}/path/example.org;${anchor('valid.net')}`);
            expect(rawInputResult).toBe(
                `${protocol}${hostname}/path/example.org;<a href="https://valid.net" data-raw-href="valid.net" data-link-variant="auto" target="_blank" rel="noreferrer noopener">valid.net</a>`,
            );
            expect(rawHtmlResult).toBe(`<span>x</span> ${result}`);
        }
    });

    test.each([
        ['an oversized domain label', 'foo.bar', `${'a'.repeat(64)}.com`],
        ['an oversized domain', 'foo.bar', `aa.${'a.'.repeat(124)}com`],
        ['another known TLD in the local part', 'www.foo.bar', `${'a'.repeat(64)}.com`],
    ])('keeps email context visible with %s', (_name, localPart, domain) => {
        // Given an invalid email whose local part looks like a URL, with separate valid URLs on both sides.
        const input = `valid.net ${localPart}@${domain} valid.org`;
        const expected = `${anchor('valid.net')} ${localPart}@${domain} ${anchor('valid.org')}`;

        // When the complete parser applies URL and mention rules in the composer and alongside raw HTML.
        const result = parser.replace(input);
        const rawInputResult = parser.replace(input, {shouldKeepRawInput: true});
        const rawHtmlResult = parser.replace(`<span>x</span> ${input}`, {shouldEscapeText: false});

        // Then the whole invalid email stays plain, without turning its local part into a URL or its domain into a mention.
        expect(result).toBe(expected);
        expect(rawInputResult).toBe(
            `<a href="https://valid.net" data-raw-href="valid.net" data-link-variant="auto" target="_blank" rel="noreferrer noopener">valid.net</a> ${localPart}@${domain} <a href="https://valid.org" data-raw-href="valid.org" data-link-variant="auto" target="_blank" rel="noreferrer noopener">valid.org</a>`,
        );
        expect(rawHtmlResult).toBe(`<span>x</span> ${expected}`);
    });

    test('does not recover URL prefixes inside raw HTML attributes or protected elements', () => {
        // Given an oversized continuation inside an anchor attribute, protected code, and a span rejected by the HTML lookaheads.
        const inputUrl = `https://${'a.'.repeat(125)}com.Thanks!`;
        const input = `<a href="${inputUrl}">label</a> <code>${inputUrl}</code> <span>${inputUrl}</span>`;

        // When autolinking inspects the original raw-HTML context.
        const result = parser.replace(input, {filterRules: ['autolink'], shouldEscapeText: false});

        // Then prefix recovery preserves the HTML and never inserts an anchor where the existing HTML rules forbid one.
        expect(result).toBe(input);
    });

    test('does not autolink URLs whose complete hostname exceeds 253 characters', () => {
        // Given hostnames at and above the DNS length limit, with every individual label remaining valid.
        const validHostname = `${'a.'.repeat(125)}com`;
        const invalidHostname = `aa.${'a.'.repeat(124)}com`;
        const validProtocolUrl = `https://${validHostname}`;
        const trailingHyphens = '-'.repeat(300);
        const invalidProtocolUrl = `https://${invalidHostname}/path`;

        // When ExpensiMark parses bare and protocol URLs at those boundaries.
        const validResult = parser.replace(validHostname);
        const validWithPunctuationResult = parser.replace(`${validHostname}.`);
        const validProtocolWithPunctuationResult = parser.replace(`${validProtocolUrl}.`);
        const validProtocolWithTrailingHyphensResult = parser.replace(`${validProtocolUrl}${trailingHyphens}`);
        const invalidResult = parser.replace(invalidHostname);
        const invalidProtocolResult = parser.replace(invalidProtocolUrl);

        // Then it links the valid hostname without counting punctuation and leaves oversized hostnames plain.
        expect(validResult).toBe(anchor(validHostname));
        expect(validWithPunctuationResult).toBe(`${anchor(validHostname)}.`);
        expect(validProtocolWithPunctuationResult).toBe(`${anchor(validProtocolUrl)}.`);
        expect(validProtocolWithTrailingHyphensResult).toBe(`${anchor(validProtocolUrl)}${trailingHyphens}`);
        expect(invalidResult).toBe(invalidHostname);
        expect(invalidProtocolResult).toBe(invalidProtocolUrl);
    });

    test.each([
        ['labeled link', (url) => `[label](${url}/path)`],
        ['image', (url) => `![alt](${url}/image.png)`],
        ['video', (url) => `![video](${url}/video.mp4)`],
    ])('does not parse a %s whose complete hostname exceeds 253 characters', (_name, createInput) => {
        // Given URL-based Markdown whose hostname exceeds the DNS limit without exceeding any individual label limit.
        const hostname = `aa.${'a.'.repeat(124)}com`;
        const input = createInput(`https://${hostname}`);

        // When ExpensiMark parses the Markdown.
        const result = parser.replace(input);

        // Then it leaves the invalid URL-based Markdown unchanged instead of generating HTML with that hostname.
        expect(result).toBe(input);
    });

    test('preserves the ftps protocol when autolinking a candidate', () => {
        const input = 'ftps://example.com/file';
        expect(parser.replace(input)).toBe('<a href="ftps://example.com/file" target="_blank" rel="noreferrer noopener">ftps://example.com/file</a>');
        expect(parser.replace(input, {shouldKeepRawInput: true})).toBe(
            '<a href="ftps://example.com/file" data-raw-href="ftps://example.com/file" data-link-variant="auto" target="_blank" rel="noreferrer noopener">ftps://example.com/file</a>',
        );
    });

    test('autolinks a protocol URL with a dotless host and dotted path', () => {
        const input = 'http://localhost:3000/foo.app';
        expect(parser.replace(input)).toBe('<a href="http://localhost:3000/foo.app" target="_blank" rel="noreferrer noopener">http://localhost:3000/foo.app</a>');
        expect(parser.replace(input, {shouldKeepRawInput: true})).toBe(
            '<a href="http://localhost:3000/foo.app" data-raw-href="http://localhost:3000/foo.app" data-link-variant="auto" target="_blank" rel="noreferrer noopener">http://localhost:3000/foo.app</a>',
        );
    });

    test('does not autolink a URL-looking video label', () => {
        const input = '![example.com](https://example.com/video.mp4)';
        expect(parser.replace(input)).toBe('<video data-expensify-source="https://example.com/video.mp4" >example.com</video>');
        expect(parser.replace(input, {shouldKeepRawInput: true})).toBe(
            '<video data-expensify-source="https://example.com/video.mp4" data-raw-href="https://example.com/video.mp4" data-link-variant="labeled" >example.com</video>',
        );
    });

    test('does not autolink inside nested protected tags', () => {
        const input = '<code><code>example.com</code>after.com</code> outside.com';
        expect(parser.replace(input, {shouldEscapeText: false})).toBe(
            '<code><code>example.com</code>after.com</code> <a href="https://outside.com" target="_blank" rel="noreferrer noopener">outside.com</a>',
        );
    });

    test.each([
        ['<a><span>*bold*</span></a>', '<a><span><strong>bold</strong></span></a>'],
        ['<code><h1>example.com</h1></code>', `<code><h1>${anchor('example.com')}</h1></code>`],
    ])('preserves complete-text regex behavior for nested raw HTML in %s', (input, expected) => {
        // Given valid raw HTML nested around Markdown or a URL, because raw HTML callers rely on the established parser output.

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it keeps the old full-text parser behavior, so nested markup does not change the output.
        expect(result).toBe(expected);
    });

    test('does not carry raw anchor context across a newline and inline code', () => {
        // Given a URL followed by inline code with a closing anchor tag on the next line, because tag context must not leak between separate content.
        const input = 'example.com\n`</a>`';

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it links the URL and preserves the inline code, because anchor context must not cross a newline.
        expect(result).toBe(`${anchor('example.com')}<br /><code></a></code>`);
    });

    test.each(['a', 'code', 'pre', 'video'])('does not treat an unclosed <%s> tag as protected', (tagName) => {
        // Given raw and escaped input with an unclosed tag before a URL, because incomplete markup must not swallow all following content.
        const input = `<${tagName}>example.com`;

        // When ExpensiMark parses both forms of the input.
        const rawResult = parser.replace(input, {shouldEscapeText: false});
        const escapedResult = parser.replace(input);

        // Then it links the URL in both modes, because an unclosed tag cannot protect all following text.
        expect(rawResult).toBe(`<${tagName}>${anchor('example.com')}`);
        expect(escapedResult).toBe(`&lt;${tagName}&gt;${anchor('example.com')}`);
    });

    test('protects a matched nested tag without letting an unclosed outer tag hide later URLs', () => {
        // Given an unclosed outer code tag with a complete nested pre tag between two URLs, because each HTML boundary must be handled independently.
        const input = '<code>before.com<pre>inside.com</pre>after.com';

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it preserves the complete nested tag but still links URLs outside it, so an unclosed outer tag does not hide later content.
        expect(result).toBe(`<code>${anchor('before.com')}<pre>inside.com</pre>${anchor('after.com')}`);
    });

    test('does not match a generated closing anchor with an earlier unclosed anchor', () => {
        // Given Markdown that generates an anchor after an unrelated unclosed raw anchor tag, because generated tags must not reclassify earlier raw text.
        const input = '<a>*bold* ~strike~ <unfinished after.com';

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it formats all later content correctly, because generated closing tags must not close unrelated raw tags.
        expect(result).toBe(`<a><strong>bold</strong> <del>strike</del> <unfinished ${anchor('after.com')}`);
    });

    test.each([
        ['<unfinished example.com `code`', `<unfinished ${anchor('example.com')} <code>code</code>`],
        ['<unfinished example.com 😄', `<unfinished ${anchor('example.com')} <emoji>😄</emoji>`],
        ['<unfinished example.com [label](https://example.com)', `<unfinished ${anchor('example.com')} ${anchor('https://example.com', 'label')}`],
        ['<unfinished example.com ![alt](https://example.com/image.png)', `<unfinished ${anchor('example.com')} <img src="https://example.com/image.png" alt="alt" />`],
        [
            '<unfinished example.com ![video](https://example.com/video.mp4)',
            `<unfinished ${anchor('example.com')} <video data-expensify-source="https://example.com/video.mp4" >video</video>`,
        ],
        ['# heading <unfinished example.com', `<h1>heading <unfinished ${anchor('example.com')}</h1>`],
        ['<unfinished example.com @here', `<unfinished ${anchor('example.com')} <mention-here>@here</mention-here>`],
    ])('keeps URLs between malformed HTML and generated HTML in %s', (input, expected) => {
        // Given a URL after malformed HTML and before Markdown that generates more HTML, because malformed content must not stop parsing the remaining text.

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it still links the URL and formats the later Markdown, so malformed HTML does not stop the remaining scan.
        expect(result).toBe(expected);
    });

    test('keeps a less-than character inside a quoted tag attribute protected', () => {
        // Given raw HTML with a less-than character inside a quoted attribute value, because quoted text is content rather than a new tag boundary.
        const input = '<code title="a<b">example.com</code>';

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it leaves the code content untouched, because a quoted less-than character does not start another tag.
        expect(result).toBe(input);
    });

    test.each([
        ['before.com <unfinished after.com', `${anchor('before.com')} <unfinished ${anchor('after.com')}`],
        ['<span>example.com</span>', '<span>example.com</span>'],
        ['example.com >', 'example.com >'],
        ['example.com text </span>', 'example.com text </span>'],
        ['example.com <span></span></a>', 'example.com <span></span></a>'],
        ['<h1>example.com</h1>', `<h1>${anchor('example.com')}</h1>`],
        ['example.com <abbr></abbr></a>', `${anchor('example.com')} <abbr></abbr></a>`],
    ])('preserves raw HTML context when autolinking %s', (input, expected) => {
        // Given raw HTML boundaries that affect whether a nearby URL can be linked, because raw HTML callers need compatible autolink behavior.

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it matches the established parser output, so raw HTML does not change autolink behavior.
        expect(result).toBe(expected);
    });

    test.each([
        ['@*example.com*', '@<strong>example.com</strong>'],
        ['@_example.com_', '@<em>example.com</em>'],
        ['@~example.com~', '@<del>example.com</del>'],
        ['test@*example.com*', 'test@<strong>example.com</strong>'],
    ])('keeps the @ context when checking a formatted URL candidate in %s', (input, expected) => {
        expect(parser.replace(input)).toBe(expected);
        expect(parser.replace(input, {shouldKeepRawInput: true})).toBe(expected);
    });

    test.each([
        ['`~` ~strike~', '<code>~</code> ~strike~'],
        ['`x~` ~strike~', '<code>x~</code> <del>strike</del>'],
        ['[~](https://example.com) ~strike~', `${anchor('https://example.com', '~')} ~strike~`],
        ['`*` *bold*', '<code>*</code> <strong>bold</strong>'],
        ['[*](https://example.com) *bold*', `${anchor('https://example.com', '*')} <strong>bold</strong>`],
    ])('keeps protected markers when selecting Markdown pairs in %s', (input, expected) => {
        expect(parser.replace(input)).toBe(expected);
    });

    test.each([
        ['<code>*bold*', '<code><strong>bold</strong>'],
        ['<pre>~strike~', '<pre><del>strike</del>'],
        ['<a>*bold*', '<a><strong>bold</strong>'],
        ['<video>~strike~', '<video><del>strike</del>'],
    ])('does not protect Markdown after an unclosed HTML tag in %s', (input, expected) => {
        // Given Markdown after an unclosed HTML tag, because incomplete markup must not protect all remaining text.

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it formats the Markdown, because incomplete tags cannot make all following text protected.
        expect(result).toBe(expected);
    });

    test.each([
        ['*example.com*', `<strong>${anchor('example.com')}</strong>`],
        ['~example.com~', `<del>${anchor('example.com')}</del>`],
        ['*[link](https://example.com)*', `<strong>${anchor('https://example.com', 'link')}</strong>`],
        ['~[link](https://example.com)~', `<del>${anchor('https://example.com', 'link')}</del>`],
        ['*hello [link](https://example.com) after*', `<strong>hello ${anchor('https://example.com', 'link')} after</strong>`],
        ['~hello [link](https://example.com) after~', `<del>hello ${anchor('https://example.com', 'link')} after</del>`],
        ['*hello `world` after*', '<strong>hello <code>world</code> after</strong>'],
        ['~hello `world` after~', '<del>hello <code>world</code> after</del>'],
        ['*before example.com after*', `<strong>before ${anchor('example.com')} after</strong>`],
        ['~before example.com after~', `<del>before ${anchor('example.com')} after</del>`],
    ])('preserves formatting for %s', (input, expected) => {
        expect(parser.replace(input)).toBe(expected);
    });

    test.each([
        ['*bold*', '<strong>bold</strong>'],
        ['~strikethrough~', '<del>strikethrough</del>'],
    ])('parses %s after long plain text', (input, expected) => {
        const prefix = 'a'.repeat(14500);
        expect(parser.replace(`${prefix} ${input}`)).toBe(`${prefix} ${expected}`);
    });

    test.each([
        ['*bold* >', '*bold* >'],
        ['~strike~ >', '~strike~ >'],
        ['*one* > *two*', '<strong>one* > *two</strong>'],
        ['~one~ > ~two~', '<del>one~ > ~two</del>'],
        ['< *bold* </span>', '< *bold* </span>'],
        ['< ~strike~ </span>', '< ~strike~ </span>'],
        ['*bold* </span>', '<strong>bold</strong> </span>'],
        ['~strike~ </span>', '<del>strike</del> </span>'],
    ])('preserves raw HTML context when parsing Markdown in %s', (input, expected) => {
        // Given Markdown next to raw HTML boundary characters, because those boundaries affected the legacy marker-pairing result.

        // When ExpensiMark parses the input without escaping HTML.
        const result = parser.replace(input, {shouldEscapeText: false});

        // Then it keeps the established Markdown output, so HTML-like text does not change marker pairing.
        expect(result).toBe(expected);
    });

    test('preserves distant raw HTML context without passing the long suffix to the Markdown regex', () => {
        // Given long raw input whose trailing HTML-like boundary affects an earlier Markdown range, because long inputs must preserve existing formatting behavior.
        const longText = 'a'.repeat(14500);

        // When ExpensiMark parses the input without escaping HTML.
        const boldResult = parser.replace(`*bold* ${longText} >`, {shouldEscapeText: false});
        const strikeResult = parser.replace(`~strike~ ${longText} </code>`, {shouldEscapeText: false});

        // Then it preserves the old output, so a distant boundary does not unexpectedly change the earlier Markdown range.
        expect(boldResult).toBe(`*bold* ${longText} >`);
        expect(strikeResult).toBe(`~strike~ ${longText} </code>`);
    });

    test('preserves raw link data used by live markdown', () => {
        const input = '*hello [link](https://example.com) and example.com after*';
        const expected =
            '<strong>hello <a href="https://example.com" data-raw-href="https://example.com" data-link-variant="labeled" target="_blank" rel="noreferrer noopener">link</a> and ' +
            '<a href="https://example.com" data-raw-href="example.com" data-link-variant="auto" target="_blank" rel="noreferrer noopener">example.com</a> after</strong>';
        expect(parser.replace(input, {shouldKeepRawInput: true})).toBe(expected);
    });

    test.each([
        ['*_*~*_', '*<em>*~*</em>'],
        ['*~*~*~', '<strong>~</strong>~*~'],
        ['_~_/_~*~_', '<em>~</em>/<em>~*~</em>'],
    ])('preserves existing parsing for overlapping markers in %s', (input, expected) => {
        expect(parser.replace(input)).toBe(expected);
    });
});

test('Test Url, where double quote is not allowed', () => {
    const urlTestStartString =
        '"om https://www.she.com/"\n' +
        '"om https://www.she.com"\n' +
        '"https://www.she.com/ end"\n' +
        '"https://www.she.com end"\n' +
        'https://www.she.com/path?test="123"\n' +
        'https://www.she.com/path?test="123/"\n' +
        '"https://www.she.com/path?test="123"\n' +
        '"https://www.she.com/path?test="123/"\n' +
        'https://www.she.com/path?test=123"\n' +
        'https://www.she.com/path?test=123/"\n' +
        'https://www.she.com/path?test=/"123"\n' +
        'https://www.she.com/path?test=/"123/"';
    const urlTestReplacedString =
        '&quot;om <a href="https://www.she.com/" target="_blank" rel="noreferrer noopener">https://www.she.com/</a>&quot;<br />' +
        '&quot;om <a href="https://www.she.com" target="_blank" rel="noreferrer noopener">https://www.she.com</a>&quot;<br />' +
        '&quot;<a href="https://www.she.com/" target="_blank" rel="noreferrer noopener">https://www.she.com/</a> end&quot;<br />' +
        '&quot;<a href="https://www.she.com" target="_blank" rel="noreferrer noopener">https://www.she.com</a> end&quot;<br />' +
        '<a href="https://www.she.com/path?test=" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=</a>&quot;123&quot;<br />' +
        '<a href="https://www.she.com/path?test=" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=</a>&quot;123/&quot;<br />' +
        '&quot;<a href="https://www.she.com/path?test=" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=</a>&quot;123&quot;<br />' +
        '&quot;<a href="https://www.she.com/path?test=" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=</a>&quot;123/&quot;<br />' +
        '<a href="https://www.she.com/path?test=123" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=123</a>&quot;<br />' +
        '<a href="https://www.she.com/path?test=123/" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=123/</a>&quot;<br />' +
        '<a href="https://www.she.com/path?test=/" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=/</a>&quot;123&quot;<br />' +
        '<a href="https://www.she.com/path?test=/" target="_blank" rel="noreferrer noopener">https://www.she.com/path?test=/</a>&quot;123/&quot;';
    expect(parser.replace(urlTestStartString)).toBe(urlTestReplacedString);
});

test('Test url replacements', () => {
    const urlTestStartString =
        'Testing ' +
        'foo.com ' +
        'www.foo.com ' +
        'http://www.foo.com ' +
        'http://foo.com/blah_blah ' +
        'http://foo.com/blah_blah/ ' +
        'http://foo.com/blah_blah_(wikipedia) ' +
        'http://www.example.com/wpstyle/?p=364 ' +
        'https://www.example.com/foo/?bar=baz&inga=42&quux ' +
        'http://foo.com/(something)?after=parens ' +
        'http://code.google.com/events/#&product=browser ' +
        'http://foo.bar/?q=Test%20URL-encoded%20stuff ' +
        'http://www.test.com/path?param=123#123 ' +
        'http://1337.net ' +
        'http://a.b-c.de/ ' +
        'https://sd1.sd2.docs.google.com/ ' +
        'https://expensify.cash/#/r/1234 ' +
        'https://github.com/Expensify/ReactNativeChat/pull/6.45 ' +
        'https://github.com/Expensify/Expensify/issues/143,231 ' +
        'testRareTLDs.beer ' +
        'test@expensify.com ' +
        'test.completelyFakeTLD ' +
        'https://www.expensify.com/_devportal/tools/logSearch/#query=request_id:(%22Ufjjim%22)+AND+timestamp:[2021-01-08T03:48:10.389Z+TO+2021-01-08T05:48:10.389Z]&index=logs_expensify-008878) ' +
        'http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled ' +
        'https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash ' +
        'https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash ' +
        'mm..food ' +
        'upwork.com/jobs/~016781e062ce860b84 ' +
        "https://bastion1.sjc/logs/app/kibana#/discover?_g=()&_a=(columns:!(_source),index:'2125cbe0-28a9-11e9-a79c-3de0157ed580',interval:auto,query:(language:lucene,query:''),sort:!(timestamp,desc)) " +
        "google.com/maps/place/The+Flying'+Saucer/@42.4043314,-86.2742418,15z/data=!4m5!3m4!1s0x0:0xe28f6108670216bc!8m2!3d42.4043316!4d-86.2742121 " +
        'google.com/maps/place/%E9%9D%92%E5%B3%B6%E9%80%A3%E7%B5%A1%E8%88%B9%E4%B9%97%E5%A0%B4/@33.7363156,132.4877213,17.78z/data=!4m5!3m4!1s0x3545615c8c65bf7f:0xb89272c1a705a33f!8m2!3d33.7366776!4d132.4878843 ' +
        'https://www.google.com/maps/place/Taj+Mahal+@is~%22Awesome%22/@27.1751496,78.0399535,17z/data=!4m12!1m6!3m5!1s0x39747121d702ff6d:0xdd2ae4803f767dde!2sTaj+Mahal!8m2!3d27.1751448!4d78.0421422!3m4!1s0x39747121d702ff6d:0xdd2ae4803f767dde!8m2!3d27.1751448!4d78.0421422 ' +
        'https://www.facebook.com/hashtag/__main/?__eep__=6 ' +
        'https://example.com/~username/foo~bar.txt ' +
        'http://example.com/foo/*/bar/*/test.txt ' +
        'test-.com ' +
        '-test.com ' +
        '@test.com ' +
        '@test.com test.com ' +
        '@test.com @test.com ';

    const urlTestReplacedString =
        'Testing ' +
        '<a href="https://foo.com" target="_blank" rel="noreferrer noopener">foo.com</a> ' +
        '<a href="https://www.foo.com" target="_blank" rel="noreferrer noopener">www.foo.com</a> ' +
        '<a href="http://www.foo.com" target="_blank" rel="noreferrer noopener">http://www.foo.com</a> ' +
        '<a href="http://foo.com/blah_blah" target="_blank" rel="noreferrer noopener">http://foo.com/blah_blah</a> ' +
        '<a href="http://foo.com/blah_blah/" target="_blank" rel="noreferrer noopener">http://foo.com/blah_blah/</a> ' +
        '<a href="http://foo.com/blah_blah_(wikipedia)" target="_blank" rel="noreferrer noopener">http://foo.com/blah_blah_(wikipedia)</a> ' +
        '<a href="http://www.example.com/wpstyle/?p=364" target="_blank" rel="noreferrer noopener">http://www.example.com/wpstyle/?p=364</a> ' +
        '<a href="https://www.example.com/foo/?bar=baz&amp;inga=42&amp;quux" target="_blank" rel="noreferrer noopener">https://www.example.com/foo/?bar=baz&amp;inga=42&amp;quux</a> ' +
        '<a href="http://foo.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">http://foo.com/(something)?after=parens</a> ' +
        '<a href="http://code.google.com/events/#&amp;product=browser" target="_blank" rel="noreferrer noopener">http://code.google.com/events/#&amp;product=browser</a> ' +
        '<a href="http://foo.bar/?q=Test%20URL-encoded%20stuff" target="_blank" rel="noreferrer noopener">http://foo.bar/?q=Test%20URL-encoded%20stuff</a> ' +
        '<a href="http://www.test.com/path?param=123#123" target="_blank" rel="noreferrer noopener">http://www.test.com/path?param=123#123</a> ' +
        '<a href="http://1337.net" target="_blank" rel="noreferrer noopener">http://1337.net</a> ' +
        '<a href="http://a.b-c.de/" target="_blank" rel="noreferrer noopener">http://a.b-c.de/</a> ' +
        '<a href="https://sd1.sd2.docs.google.com/" target="_blank" rel="noreferrer noopener">https://sd1.sd2.docs.google.com/</a> ' +
        '<a href="https://expensify.cash/#/r/1234" target="_blank" rel="noreferrer noopener">https://expensify.cash/#/r/1234</a> ' +
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/6.45" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/6.45</a> ' +
        '<a href="https://github.com/Expensify/Expensify/issues/143,231" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/Expensify/issues/143,231</a> ' +
        '<a href="https://testraretlds.beer" target="_blank" rel="noreferrer noopener">testRareTLDs.beer</a> ' +
        '<a href="mailto:test@expensify.com">test@expensify.com</a> ' +
        'test.completelyFakeTLD ' +
        '<a href="https://www.expensify.com/_devportal/tools/logSearch/#query=request_id:(%22Ufjjim%22)+AND+timestamp:[2021-01-08T03:48:10.389Z+TO+2021-01-08T05:48:10.389Z]&amp;index=logs_expensify-008878" target="_blank" rel="noreferrer noopener">https://www.expensify.com/_devportal/tools/logSearch/#query=request_id:(%22Ufjjim%22)+AND+timestamp:[2021-01-08T03:48:10.389Z+TO+2021-01-08T05:48:10.389Z]&amp;index=logs_expensify-008878</a>) ' +
        '<a href="http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled" target="_blank" rel="noreferrer noopener">http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled</a> ' +
        '<a href="https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash</a> ' +
        '<a href="https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/Expensify.cash/issues/123#:~:text=Please%20work/Expensify.cash</a> ' +
        'mm..food ' +
        '<a href="https://upwork.com/jobs/~016781e062ce860b84" target="_blank" rel="noreferrer noopener">upwork.com/jobs/~016781e062ce860b84</a> ' +
        '<a href="https://bastion1.sjc/logs/app/kibana#/discover?_g=()&amp;_a=(columns:!(_source),index:&#x27;2125cbe0-28a9-11e9-a79c-3de0157ed580&#x27;,interval:auto,query:(language:lucene,query:&#x27;&#x27;),sort:!(timestamp,desc))" target="_blank" rel="noreferrer noopener">https://bastion1.sjc/logs/app/kibana#/discover?_g=()&amp;_a=(columns:!(_source),index:&#x27;2125cbe0-28a9-11e9-a79c-3de0157ed580&#x27;,interval:auto,query:(language:lucene,query:&#x27;&#x27;),sort:!(timestamp,desc))</a> ' +
        '<a href="https://google.com/maps/place/The+Flying&#x27;+Saucer/@42.4043314,-86.2742418,15z/data=!4m5!3m4!1s0x0:0xe28f6108670216bc!8m2!3d42.4043316!4d-86.2742121" target="_blank" rel="noreferrer noopener">google.com/maps/place/The+Flying&#x27;+Saucer/@42.4043314,-86.2742418,15z/data=!4m5!3m4!1s0x0:0xe28f6108670216bc!8m2!3d42.4043316!4d-86.2742121</a> ' +
        '<a href="https://google.com/maps/place/%E9%9D%92%E5%B3%B6%E9%80%A3%E7%B5%A1%E8%88%B9%E4%B9%97%E5%A0%B4/@33.7363156,132.4877213,17.78z/data=!4m5!3m4!1s0x3545615c8c65bf7f:0xb89272c1a705a33f!8m2!3d33.7366776!4d132.4878843" target="_blank" rel="noreferrer noopener">google.com/maps/place/%E9%9D%92%E5%B3%B6%E9%80%A3%E7%B5%A1%E8%88%B9%E4%B9%97%E5%A0%B4/@33.7363156,132.4877213,17.78z/data=!4m5!3m4!1s0x3545615c8c65bf7f:0xb89272c1a705a33f!8m2!3d33.7366776!4d132.4878843</a> ' +
        '<a href="https://www.google.com/maps/place/Taj+Mahal+@is~%22Awesome%22/@27.1751496,78.0399535,17z/data=!4m12!1m6!3m5!1s0x39747121d702ff6d:0xdd2ae4803f767dde!2sTaj+Mahal!8m2!3d27.1751448!4d78.0421422!3m4!1s0x39747121d702ff6d:0xdd2ae4803f767dde!8m2!3d27.1751448!4d78.0421422" target="_blank" rel="noreferrer noopener">https://www.google.com/maps/place/Taj+Mahal+@is~%22Awesome%22/@27.1751496,78.0399535,17z/data=!4m12!1m6!3m5!1s0x39747121d702ff6d:0xdd2ae4803f767dde!2sTaj+Mahal!8m2!3d27.1751448!4d78.0421422!3m4!1s0x39747121d702ff6d:0xdd2ae4803f767dde!8m2!3d27.1751448!4d78.0421422</a> ' +
        '<a href="https://www.facebook.com/hashtag/__main/?__eep__=6" target="_blank" rel="noreferrer noopener">https://www.facebook.com/hashtag/__main/?__eep__=6</a> ' +
        '<a href="https://example.com/~username/foo~bar.txt" target="_blank" rel="noreferrer noopener">https://example.com/~username/foo~bar.txt</a> ' +
        '<a href="http://example.com/foo/*/bar/*/test.txt" target="_blank" rel="noreferrer noopener">http://example.com/foo/*/bar/*/test.txt</a> ' +
        'test-.com ' +
        '-<a href="https://test.com" target="_blank" rel="noreferrer noopener">test.com</a> ' +
        '<mention-short>@test.com</mention-short> ' +
        '<mention-short>@test.com</mention-short> <a href="https://test.com" target="_blank" rel="noreferrer noopener">test.com</a> ' +
        '<mention-short>@test.com</mention-short> <mention-short>@test.com</mention-short> ';

    expect(parser.replace(urlTestStartString)).toBe(urlTestReplacedString);
});

test('Test markdown style link with various styles', () => {
    const testString =
        'Go to ~[Expensify](https://www.expensify.com)~ ' +
        '_[Expensify](https://www.expensify.com)_ ' +
        '*[Expensify](https://www.expensify.com)* ' +
        '[Expensify!](https://www.expensify.com) ' +
        '[Expensify?](https://www.expensify.com) ' +
        '[Expensify](https://www.expensify-test.com) ' +
        '[Expensify](https://www.expensify.com/settings?param={%22section%22:%22account%22}) ' +
        '[Expensify](https://www.expensify.com/settings?param=(%22section%22+%22account%22)) ' +
        '[Expensify](https://www.expensify.com/settings?param=[%22section%22:%22account%22]) ' +
        '[https://www.facebook.com/hashtag/__main/?__eep__=6](https://www.facebook.com/hashtag/__main/?__eep__=6) ' +
        '[https://example.com/~username/foo~bar.txt](https://example.com/~username/foo~bar.txt) ' +
        '[http://example.com/foo/*/bar/*/test.txt](http://example.com/foo/*/bar/*/test.txt)';

    const resultString =
        'Go to <del><a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a></del> ' +
        '<em><a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a></em> ' +
        '<strong><a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify</a></strong> ' +
        '<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify!</a> ' +
        '<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">Expensify?</a> ' +
        '<a href="https://www.expensify-test.com" target="_blank" rel="noreferrer noopener">Expensify</a> ' +
        '<a href="https://www.expensify.com/settings?param={%22section%22:%22account%22}" target="_blank" rel="noreferrer noopener">Expensify</a> ' +
        '<a href="https://www.expensify.com/settings?param=(%22section%22+%22account%22)" target="_blank" rel="noreferrer noopener">Expensify</a> ' +
        '<a href="https://www.expensify.com/settings?param=[%22section%22:%22account%22]" target="_blank" rel="noreferrer noopener">Expensify</a> ' +
        '<a href="https://www.facebook.com/hashtag/__main/?__eep__=6" target="_blank" rel="noreferrer noopener">https://www.facebook.com/hashtag/__main/?__eep__=6</a> ' +
        '<a href="https://example.com/~username/foo~bar.txt" target="_blank" rel="noreferrer noopener">https://example.com/~username/foo~bar.txt</a> ' +
        '<a href="http://example.com/foo/*/bar/*/test.txt" target="_blank" rel="noreferrer noopener">http://example.com/foo/*/bar/*/test.txt</a>';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test links that end in a comma autolink correctly', () => {
    const testString = 'https://github.com/Expensify/Expensify/issues/143231,';
    const resultString = '<a href="https://github.com/Expensify/Expensify/issues/143231" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/Expensify/issues/143231</a>,';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test links inside two backticks are not autolinked', () => {
    const testString = '`https://github.com/Expensify/Expensify/issues/143231`';
    const resultString = '<code>https://github.com/Expensify/Expensify/issues/143231</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test a period at the end of a link autolinks correctly', () => {
    const testString = 'https://github.com/Expensify/ReactNativeChat/pull/645.';
    const resultString =
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>.';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test a url ending with a question mark autolinks correctly', () => {
    const testCases = [
        {
            testString: 'https://github.com/Expensify/ReactNativeChat/pull/645?',
            resultString:
                '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>?',
        },
        {
            testString: 'https://github.com/Expensify/ReactNativeChat/pull/645?test',
            resultString:
                '<a href="https://github.com/Expensify/ReactNativeChat/pull/645?test" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645?test</a>',
        },
    ];
    for (const testCase of testCases) {
        expect(parser.replace(testCase.testString)).toBe(testCase.resultString);
    }
});

test('Test urls with unmatched closing parentheses autolinks correctly', () => {
    const testCases = [
        {
            testString: 'https://github.com/Expensify/ReactNativeChat/pull/645)',
            resultString:
                '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>)',
        },
        {
            testString: 'https://github.com/Expensify/ReactNativeChat/pull/test(645))',
            resultString:
                '<a href="https://github.com/Expensify/ReactNativeChat/pull/test(645)" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/test(645)</a>)',
        },
        {
            testString: 'google.com/(toto))titi)',
            resultString: '<a href="https://google.com/(toto)" target="_blank" rel="noreferrer noopener">google.com/(toto)</a>)titi)',
        },
    ];
    for (const testCase of testCases) {
        expect(parser.replace(testCase.testString)).toBe(testCase.resultString);
    }
});

test('Test urls ending with special characters followed by unmatched closing parentheses autolinks correctly', () => {
    const testString =
        'https://github.com/Expensify/ReactNativeChat/pull/645.) ' +
        'https://github.com/Expensify/ReactNativeChat/pull/645$) ' +
        'https://github.com/Expensify/ReactNativeChat/pull/645*) ' +
        'https://github.com/Expensify/ReactNativeChat/pull/645+) ' +
        'https://github.com/Expensify/ReactNativeChat/pull/645!) ' +
        'https://github.com/Expensify/ReactNativeChat/pull/645,) ' +
        'https://github.com/Expensify/ReactNativeChat/pull/645=) ' +
        'https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings. ' +
        'https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings.. ' +
        'https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings..) ' +
        '[https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings] ' +
        'https://google.com/path?param=) ' +
        'https://google.com/path#fragment!) ';
    const resultString =
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>.) ' +
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>$) ' +
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>*) ' +
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>+) ' +
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>!) ' +
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>,) ' +
        '<a href="https://github.com/Expensify/ReactNativeChat/pull/645" target="_blank" rel="noreferrer noopener">https://github.com/Expensify/ReactNativeChat/pull/645</a>=) ' +
        '<a href="https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings</a>. ' +
        '<a href="https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings</a>.. ' +
        '<a href="https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings</a>..) ' +
        '[<a href="https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/get-assistance/WorkspaceGeneralSettings</a>] ' +
        '<a href="https://google.com/path?param=" target="_blank" rel="noreferrer noopener">https://google.com/path?param=</a>) ' +
        '<a href="https://google.com/path#fragment!" target="_blank" rel="noreferrer noopener">https://google.com/path#fragment!</a>) ';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test urls autolinks correctly', () => {
    const testCases = [
        {
            testString: 'test@expensify.com https://www.expensify.com',
            resultString:
                '<a href="mailto:test@expensify.com">test@expensify.com</a> <a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com</a>',
        },
        {
            testString: 'test@expensify.com-https://www.expensify.com',
            resultString:
                '<a href="mailto:test@expensify.com">test@expensify.com</a>-<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com</a>',
        },
        {
            testString: 'test@expensify.com/https://www.expensify.com',
            resultString:
                '<a href="mailto:test@expensify.com">test@expensify.com</a>/<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com</a>',
        },
        {
            testString: 'test@expensify.com?https://www.expensify.com',
            resultString:
                '<a href="mailto:test@expensify.com">test@expensify.com</a>?<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com</a>',
        },
        {
            testString: 'test@expensify.com>https://www.expensify.com',
            resultString:
                '<a href="mailto:test@expensify.com">test@expensify.com</a>&gt;<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com</a>',
        },
        {
            testString: 'https://staging.new.expensify.com/details/test@expensify.com',
            resultString:
                '<a href="https://staging.new.expensify.com/details/test@expensify.com" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/details/test@expensify.com</a>',
        },
        {
            testString: 'staging.new.expensify.com/details',
            resultString: '<a href="https://staging.new.expensify.com/details" target="_blank" rel="noreferrer noopener">staging.new.expensify.com/details</a>',
        },
        {
            testString: 'https://www.expensify.com?name=test&email=test@expensify.com',
            resultString:
                '<a href="https://www.expensify.com?name=test&amp;email=test@expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com?name=test&amp;email=test@expensify.com</a>',
        },
        {
            testString: 'https://staging.new.expensify.com/details?login=testing@gmail.com',
            resultString:
                '<a href="https://staging.new.expensify.com/details?login=testing@gmail.com" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/details?login=testing@gmail.com</a>',
        },
        {
            testString: 'staging.new.expensify.com/details?login=testing@gmail.com',
            resultString:
                '<a href="https://staging.new.expensify.com/details?login=testing@gmail.com" target="_blank" rel="noreferrer noopener">staging.new.expensify.com/details?login=testing@gmail.com</a>',
        },
        {
            testString: 'http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled',
            resultString:
                '<a href="http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled" target="_blank" rel="noreferrer noopener">http://necolas.github.io/react-native-web/docs/?path=/docs/components-pressable--disabled</a>',
        },
        {
            testString: '-https://www.expensify.com /https://www.expensify.com @https://www.expensify.com',
            resultString:
                '-<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com</a> /<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">https://www.expensify.com</a> @https://www.expensify.com',
        },
        {
            testString: 'expensify.com -expensify.com @expensify.com',
            resultString:
                '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener">expensify.com</a> -<a href="https://expensify.com" target="_blank" rel="noreferrer noopener">expensify.com</a> <mention-short>@expensify.com</mention-short>',
        },
        {
            testString: 'https//www.expensify.com',
            resultString: 'https//<a href="https://www.expensify.com" target="_blank" rel="noreferrer noopener">www.expensify.com</a>',
        },
        {
            testString: '//www.expensify.com?name=test&email=test@expensify.com',
            resultString:
                '//<a href="https://www.expensify.com?name=test&amp;email=test@expensify.com" target="_blank" rel="noreferrer noopener">www.expensify.com?name=test&amp;email=test@expensify.com</a>',
        },
        {
            testString: '//staging.new.expensify.com/details?login=testing@gmail.com',
            resultString:
                '//<a href="https://staging.new.expensify.com/details?login=testing@gmail.com" target="_blank" rel="noreferrer noopener">staging.new.expensify.com/details?login=testing@gmail.com</a>',
        },
        {
            testString: '/details?login=testing@gmail.com',
            resultString: '/details?login=<a href="mailto:testing@gmail.com">testing@gmail.com</a>',
        },
        {
            testString: '?name=test&email=test@expensify.com',
            resultString: '?name=test&amp;email=<a href="mailto:test@expensify.com">test@expensify.com</a>',
        },
        {
            testString: 'example.com/https://www.expensify.com',
            resultString: '<a href="https://example.com/https://www.expensify.com" target="_blank" rel="noreferrer noopener">example.com/https://www.expensify.com</a>',
        },
        {
            testString: 'test@gmail.com staging.new.expensify.com/details?login=testing@gmail.com&redirectUrl=https://google.com',
            resultString:
                '<a href="mailto:test@gmail.com">test@gmail.com</a> <a href="https://staging.new.expensify.com/details?login=testing@gmail.com&amp;redirectUrl=https://google.com" target="_blank" rel="noreferrer noopener">staging.new.expensify.com/details?login=testing@gmail.com&amp;redirectUrl=https://google.com</a>',
        },
        {
            testString: 'test@gmail.com //staging.new.expensify.com/details?login=testing@gmail.com&redirectUrl=https://google.com',
            resultString:
                '<a href="mailto:test@gmail.com">test@gmail.com</a> //<a href="https://staging.new.expensify.com/details?login=testing@gmail.com&amp;redirectUrl=https://google.com" target="_blank" rel="noreferrer noopener">staging.new.expensify.com/details?login=testing@gmail.com&amp;redirectUrl=https://google.com</a>',
        },
        {
            testString: 'test@gmail.com-https://staging.new.expensify.com/details?login=testing@gmail.com&redirectUrl=https://google.com',
            resultString:
                '<a href="mailto:test@gmail.com">test@gmail.com</a>-<a href="https://staging.new.expensify.com/details?login=testing@gmail.com&amp;redirectUrl=https://google.com" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/details?login=testing@gmail.com&amp;redirectUrl=https://google.com</a>',
        },
        {
            testString: 'test@gmail.com/https://example.com/google@email.com?email=asd@email.com',
            resultString:
                '<a href="mailto:test@gmail.com">test@gmail.com</a>/<a href="https://example.com/google@email.com?email=asd@email.com" target="_blank" rel="noreferrer noopener">https://example.com/google@email.com?email=asd@email.com</a>',
        },
        {
            testString: 'test@gmail.com/test@gmail.com/https://example.com/google@email.com?email=asd@email.com',
            resultString:
                '<a href="mailto:test@gmail.com">test@gmail.com</a>/<a href="mailto:test@gmail.com">test@gmail.com</a>/<a href="https://example.com/google@email.com?email=asd@email.com" target="_blank" rel="noreferrer noopener">https://example.com/google@email.com?email=asd@email.com</a>',
        },
    ];

    for (const testCase of testCases) {
        expect(parser.replace(testCase.testString)).toBe(testCase.resultString);
    }
});

test('Test markdown style email link with various styles', () => {
    const testString =
        'Go to ~[Expensify](concierge@expensify.com)~ ' +
        '_[Expensify](concierge@expensify.com)_ ' +
        '*[Expensify](concierge@expensify.com)* ' +
        '[Expensify!](no-concierge1@expensify.com) ' +
        '[Applause](applausetester+qaabecciv@applause.expensifail.com) ' +
        '[](concierge@expensify.com)' + // only parse autoEmail in ()
        '[   ](concierge@expensify.com)' + // only parse autoEmail in () and keep spaces in []
        '[   \n ](concierge@expensify.com)' + // only parse autoEmail in () and keep spaces in []
        '[ Expensify ](concierge@expensify.com)' + // edge spaces in []
        '[ Expensify Email ](concierge@expensify.com)' + // space between words in []
        '[concierge@expensify.com](concierge@expensify.com)' + // same email between [] and ()
        '[concierge@expensify.com](mailto:concierge@expensify.com)' + // same email between [] and () with mailto: in href
        '[mailto:concierge@expensify.com](concierge@expensify.com)' + // same email between [] and () with mailto: in text
        '[mailto:concierge@expensify.com](mailto:concierge@expensify.com)' + // same email between [] and () with mailto: in text and href
        '[concierge-other@expensify.com](concierge@expensify.com)' + // different emails between [] and ()
        '[(Expensify)](concierge@expensify.com)' + // () in []
        '[Expensify [Test](test@expensify.com) Test](concierge@expensify.com)' + // []() in []
        '[Expensify [Test](concierge@expensify.com)' + // [ in []
        '[Expensify ]Test](concierge@expensify.com)'; // ] in []

    const resultString =
        'Go to <del><a href="mailto:concierge@expensify.com">Expensify</a></del> ' +
        '<em><a href="mailto:concierge@expensify.com">Expensify</a></em> ' +
        '<strong><a href="mailto:concierge@expensify.com">Expensify</a></strong> ' +
        '<a href="mailto:no-concierge1@expensify.com">Expensify!</a> ' +
        '<a href="mailto:applausetester+qaabecciv@applause.expensifail.com">Applause</a> ' +
        '[](<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>)' +
        '[   ](<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>)' +
        '[   <br /> ](<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>)' +
        '<a href="mailto:concierge@expensify.com">Expensify</a>' +
        '<a href="mailto:concierge@expensify.com">Expensify Email</a>' +
        '<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>' +
        '<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>' +
        '<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>' +
        '<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>' +
        '<a href="mailto:concierge@expensify.com">concierge-other@expensify.com</a>' +
        '<a href="mailto:concierge@expensify.com">(Expensify)</a>' +
        '[Expensify <a href="mailto:test@expensify.com">Test</a> Test](<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>)' +
        '[Expensify <a href="mailto:concierge@expensify.com">Test</a>' +
        '[Expensify ]Test](<a href="mailto:concierge@expensify.com">concierge@expensify.com</a>)';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test a url with multiple underscores', () => {
    const testString = '[_example link_](https://www.facebook.com/hashtag/__main/?__eep__=6)';
    const resultString = '<a href="https://www.facebook.com/hashtag/__main/?__eep__=6" target="_blank" rel="noreferrer noopener"><em>example link</em></a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test general email link with various styles', () => {
    const testString = 'Go to concierge@expensify.com ' + 'no-concierge@expensify.com ' + 'applausetester+qaabecciv@applause.expensifail.com ';

    const resultString =
        'Go to <a href="mailto:concierge@expensify.com">concierge@expensify.com</a> ' +
        '<a href="mailto:no-concierge@expensify.com">no-concierge@expensify.com</a> ' +
        '<a href="mailto:applausetester+qaabecciv@applause.expensifail.com">applausetester+qaabecciv@applause.expensifail.com</a> ';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test markdown and url links with inconsistent starting and closing parens', () => {
    const testString =
        '[google](http://google.com/(something)?after=parens) ' +
        '([google](http://google.com/(something)?after=parens)) ' +
        '([google](https://google.com/)) ' +
        '([google](http://google.com/(something)?after=parens)))) ' +
        '((([google](http://google.com/(something)?after=parens) ' +
        '(http://foo.com/(something)?after=parens) ' +
        '(((http://foo.com/(something)?after=parens ' +
        '(((http://foo.com/(something)?after=parens))) ' +
        'http://foo.com/(something)?after=parens))) ' +
        '[Yo (click here to see a cool cat)](https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg) ' +
        '[Yo click here to see a cool cat)](https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg) ' +
        '[Yo (click here to see a cool cat](https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg) ' +
        '[Yo click * $ & here to see a cool cat](https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg) ' +
        '[Text text] more text ([link here](www.google.com))' +
        '[Text text] more text ([link [square brackets within] here](www.google.com))' +
        '[Text text] more text ([link (parenthesis within) here](www.google.com))' +
        '[Text text] more text [link here](www.google.com)' +
        '[Text text] more text ([link here  ](www.google.com))' +
        '[Text text] more text (([link here](www.google.com)))' +
        '[Text text] more text [([link here](www.google.com))]' +
        '[Text text] more text ([link here](www.google.com))[Text text] more text ([link here](www.google.com))';

    const resultString =
        '<a href="http://google.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">google</a> ' +
        '(<a href="http://google.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">google</a>) ' +
        '(<a href="https://google.com/" target="_blank" rel="noreferrer noopener">google</a>) ' +
        '(<a href="http://google.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">google</a>))) ' +
        '(((<a href="http://google.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">google</a> ' +
        '(<a href="http://foo.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">http://foo.com/(something)?after=parens</a>) ' +
        '(((<a href="http://foo.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">http://foo.com/(something)?after=parens</a> ' +
        '(((<a href="http://foo.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">http://foo.com/(something)?after=parens</a>))) ' +
        '<a href="http://foo.com/(something)?after=parens" target="_blank" rel="noreferrer noopener">http://foo.com/(something)?after=parens</a>))) ' +
        '<a href="https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg" target="_blank" rel="noreferrer noopener">Yo (click here to see a cool cat)</a> ' +
        '<a href="https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg" target="_blank" rel="noreferrer noopener">Yo click here to see a cool cat)</a> ' +
        '<a href="https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg" target="_blank" rel="noreferrer noopener">Yo (click here to see a cool cat</a> ' +
        '<a href="https://c8.alamy.com/compes/ha11pc/cookie-cat-con-sombrero-de-cowboy-y-sun-glass-ha11pc.jpg" target="_blank" rel="noreferrer noopener">Yo click * $ &amp; here to see a cool cat</a> ' +
        '[Text text] more text (<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link here</a>)' +
        '[Text text] more text (<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link [square brackets within] here</a>)' +
        '[Text text] more text (<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link (parenthesis within) here</a>)' +
        '[Text text] more text <a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link here</a>' +
        '[Text text] more text (<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link here</a>)' +
        '[Text text] more text ((<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link here</a>))' +
        '[Text text] more text [(<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link here</a>)]' +
        '[Text text] more text (<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link here</a>)[Text text] more text (<a href="https://www.google.com" target="_blank" rel="noreferrer noopener">link here</a>)';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test link: Keep spaces at both end for shouldKeepRawInput=true', () => {
    const testString = '[ link ](https://www.expensify.com)';
    const resultString = '<a href="https://www.expensify.com" data-raw-href="https://www.expensify.com" data-link-variant="labeled" target="_blank" rel="noreferrer noopener"> link </a>';
    expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
});

test('Test autolink replacement to avoid parsing nested links', () => {
    const testString =
        '[click google.com *here*](google.com) ' +
        '[click google.com ~here~](google.com) ' +
        '[click google.com _here_](google.com) ' +
        '[click google.com `here`](google.com) ' +
        '[*click* google.com here](google.com) ' +
        '[~click~ google.com here](google.com) ' +
        '[_click_ google.com here](google.com) ' +
        '[`click` google.com here](google.com) ' +
        '[`click` google.com *here*](google.com)';

    const resultString =
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">click google.com <strong>here</strong></a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">click google.com <del>here</del></a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">click google.com <em>here</em></a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">click google.com <code>here</code></a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener"><strong>click</strong> google.com here</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener"><del>click</del> google.com here</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener"><em>click</em> google.com here</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener"><code>click</code> google.com here</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener"><code>click</code> google.com <strong>here</strong></a>';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with text matching inside and outside codefence without spaces', () => {
    const testString = 'The next line should be quoted\n> Hello,I’mtext\n```\nThe next line should not be quoted\n>Hello,I’mtext\nsince its inside a codefence\n```';

    const resultString =
        'The next line should be quoted<br /><blockquote>Hello,I’mtext</blockquote><pre>The&#32;next&#32;line&#32;should&#32;not&#32;be&#32;quoted<br />&gt;Hello,I’mtext<br />since&#32;its&#32;inside&#32;a&#32;codefence<br /></pre>';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with text matching inside and outside codefence at the same line', () => {
    const testString = 'The next line should be quoted\n> Hello,I’mtext\nThe next line should not be quoted\n```\n>Hello,I’mtext\n```\nsince its inside a codefence';

    const resultString =
        'The next line should be quoted<br /><blockquote>Hello,I’mtext</blockquote>The next line should not be quoted<br /><pre>&gt;Hello,I’mtext<br /></pre>since its inside a codefence';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with text matching inside and outside codefence at the end of the text', () => {
    const testString = 'The next line should be quoted\n> Hello,I’mtext\nThe next line should not be quoted\n```\n>Hello,I’mtext\n```';

    const resultString = 'The next line should be quoted<br /><blockquote>Hello,I’mtext</blockquote>The next line should not be quoted<br /><pre>&gt;Hello,I’mtext<br /></pre>';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with text matching inside and outside codefence with quotes at the end of the text', () => {
    const testString = 'The next line should be quoted\n```\n> Hello,I’mtext\n```\nThe next line should not be quoted\n> Hello,I’mtext';

    const resultString = 'The next line should be quoted<br /><pre>&gt;&#32;Hello,I’mtext<br /></pre>The next line should not be quoted<br /><blockquote>Hello,I’mtext</blockquote>';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement and removing <br/> from <br/><pre> and </pre><br/>', () => {
    const testString = 'The next line should be quoted\n```\n>Hello,I’mtext\n```\nThe next line should not be quoted';

    const resultString = 'The next line should be quoted<br /><pre>&gt;Hello,I’mtext<br /></pre>The next line should not be quoted';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement skipping blank quotes', () => {
    const testString = '> \n>';
    const resultString = '<blockquote> </blockquote>&gt;';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with text starts with blank quote', () => {
    const testString = '> \ntest';
    const resultString = '<blockquote> </blockquote>test';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with quotes starts with blank quote row', () => {
    const testString = '> \n> test';
    const resultString = '<blockquote> <br />test</blockquote>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with quotes ends with blank quote rows', () => {
    const testString = '> test\n> \n>';
    const resultString = '<blockquote>test<br /> </blockquote>&gt;';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with quotes includes a middle blank quote row', () => {
    const testString = '> test\n> \n> test';
    const resultString = '<blockquote>test<br /> <br />test</blockquote>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with quotes includes multiple middle blank quote rows', () => {
    const testString = '> test\n> \n> \n> test\ntest\n> test\n> \n> \n> \n> test';
    const resultString = '<blockquote>test<br /> <br /> <br />test</blockquote>test<br /><blockquote>test<br /> <br /> <br /> <br />test</blockquote>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with text includes blank quotes', () => {
    const testString = '> \n> quote1 line a\n> quote1 line b\ntest\n> \ntest\n> quote2 line a\n> \n> \n> quote2 line b with an empty line above';
    const resultString =
        '<blockquote> <br />quote1 line a<br />quote1 line b</blockquote>test<br /><blockquote> </blockquote>test<br /><blockquote>quote2 line a<br /> <br /> <br />quote2 line b with an empty line above</blockquote>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown replacement with text includes multiple spaces', () => {
    const quoteTestStartString = '>   Indented\n>No indent\n>   Indented  \n>>   Nested indented  \n> >   Nested not indented  \n>     Indented ';
    const quoteTestReplacedString =
        '<blockquote>  Indented</blockquote>&gt;No indent<br /><blockquote>  Indented  <br /><blockquote>  Nested indented  </blockquote>&gt;   Nested not indented  <br />    Indented </blockquote>';
    expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
});

test('Test markdown quotes without spaces after > should not be parsed', () => {
    const testString = '>test';
    const resultString = '&gt;test';
    expect(parser.replace(testString)).toBe(resultString);
});
test('Test markdown quotes without spaces after > should not be parsed', () => {
    const testString = '>>>test';
    const resultString = '&gt;&gt;&gt;test';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test markdown quotes without spaces after > should not be parsed', () => {
    const testString = '> >>test';
    const resultString = '<blockquote>&gt;&gt;test</blockquote>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test markdown quotes without spaces after > should not be parsed', () => {
    const testString = '> > > test';
    const resultString = '<blockquote>&gt; &gt; test</blockquote>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Single char matching', () => {
    const testString = ' *1* char _1_ char ~1~ char';
    const resultString = ' <strong>1</strong> char <em>1</em> char <del>1</del> char';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test autolink with . before a slash', () => {
    const testString =
        'https://www.google.com/maps/place/Poster+Auctions+International,+Inc./@40.7384572,-73.9942151,20.17z/data=!4m13!1m7!3m6!1s0x89c259a2c5fdee77:0x1439488db9133bae!2s26+W+17th+St,+New+York,+NY+10011!3b1!8m2!3d40.7383679!4d-73.993907!3m4!1s0x89c259a2c438eb63:0x115ba65a3675338b!8m2!3d40.7384793!4d-73.9937764';
    const resultString =
        '<a href="https://www.google.com/maps/place/Poster+Auctions+International,+Inc./@40.7384572,-73.9942151,20.17z/data=!4m13!1m7!3m6!1s0x89c259a2c5fdee77:0x1439488db9133bae!2s26+W+17th+St,+New+York,+NY+10011!3b1!8m2!3d40.7383679!4d-73.993907!3m4!1s0x89c259a2c438eb63:0x115ba65a3675338b!8m2!3d40.7384793!4d-73.9937764" target="_blank" rel="noreferrer noopener">https://www.google.com/maps/place/Poster+Auctions+International,+Inc./@40.7384572,-73.9942151,20.17z/data=!4m13!1m7!3m6!1s0x89c259a2c5fdee77:0x1439488db9133bae!2s26+W+17th+St,+New+York,+NY+10011!3b1!8m2!3d40.7383679!4d-73.993907!3m4!1s0x89c259a2c438eb63:0x115ba65a3675338b!8m2!3d40.7384793!4d-73.9937764</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for backticks with prefix', () => {
    const testString = 'a`b`';
    const resultString = 'a<code>b</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for backticks with suffix', () => {
    const testString = '`a`b';
    const resultString = '<code>a</code>b';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for backticks with an escaped backtick character inside it', () => {
    const testString = 'a `;` abc `:` a';
    const resultString = 'a <code>;</code> abc <code>:</code> a';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for backticks with an escaped backtick character inside it without prefix and suffix', () => {
    const testString = '`#` abc `:`';
    const resultString = '<code>#</code> abc <code>:</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for backticks with complete escaped backtick characters inside it', () => {
    const testString = 'a `&` b `#` c `x` d `6` e `0` f `;` g `test` h';
    const resultString = 'a <code>&amp;</code> b <code>#</code> c <code>x</code> d <code>6</code> e <code>0</code> f <code>;</code> g <code>test</code> h';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for inline code blocks with only tab characters as content', () => {
    const testString = '`\u0009`';
    const resultString = '<code>	</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

// Backticks with only space characters are replaced with <code>
test('Test for backticks with only space characters as content', () => {
    const testString = '`  `';
    const resultString = '<code>&nbsp;&nbsp;</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for inline code block with triple backtick with spaces as content', () => {
    const testString = '```   ```';
    const resultString = '&#x60;&#x60;<code>&nbsp;&nbsp;&nbsp;</code>&#x60;&#x60;';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for a normal code block, an empty code block, followed by a word and a backtick', () => {
    const testString = '`hello` `` hi`';
    const resultString = '<code>hello</code> &#x60;&#x60; hi&#x60;';
    expect(parser.replace(testString)).toBe(resultString);
});

// link brackets with no content is not replaced with <a>
test('Test for link with no content', () => {
    const testString = '[  ](www.link.com)';
    const resultString = '[  ](<a href="https://www.link.com" target="_blank" rel="noreferrer noopener">www.link.com</a>)';
    expect(parser.replace(testString)).toBe(resultString);
});

// Replace the emoji with email link
test('Test for link with emoji', () => {
    const testString = '[😀](www.link.com)';
    const resultString = '<a href="https://www.link.com" target="_blank" rel="noreferrer noopener"><emoji>😀</emoji></a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test quotes markdown with blank last line', () => {
    const testString = '> test1\n> test2\n> ';
    expect(parser.replace(testString)).toBe('<blockquote>test1<br />test2<br /> </blockquote>');
});

test('Test quotes markdown with last entry lacking space', () => {
    const testString = '> test1\n> test2\n>incorrect_entry';
    expect(parser.replace(testString)).toBe('<blockquote>test1<br />test2</blockquote>&gt;incorrect_entry');
});

test('Test quotes markdown replacement with heading inside', () => {
    let testString = '> # heading';
    expect(parser.replace(testString)).toBe('<blockquote><h1>heading</h1></blockquote>');

    testString = '> # heading\n> test';
    expect(parser.replace(testString)).toBe('<blockquote><h1>heading</h1>test</blockquote>');

    testString = '> test\n> # heading\n> test';
    expect(parser.replace(testString)).toBe('<blockquote>test<br /><h1>heading</h1>test</blockquote>');

    testString = '> # heading A\n> # heading B';
    expect(parser.replace(testString)).toBe('<blockquote><h1>heading A</h1><h1>heading B</h1></blockquote>');

    testString = '> test\n>\n> # heading\n>\n>test';
    expect(parser.replace(testString)).toBe('<blockquote>test</blockquote>&gt;<br /><blockquote><h1>heading</h1></blockquote>&gt;<br />&gt;test');
});

test('Test heading1 markdown replacement with line break before or after the heading1', () => {
    const testString = 'test\n\n# heading\n\ntest';
    expect(parser.replace(testString)).toBe('test<br /><br /><h1>heading</h1><br />test');
});

test('Test heading1 markdown replacement when heading appear after the quote', () => {
    const testString = '> quote \n# heading 1 after the quote.\nHere is a multi-line\ncomment that contains *bold* string.';
    expect(parser.replace(testString)).toBe(
        '<blockquote>quote </blockquote><h1>heading 1 after the quote.</h1>Here is a multi-line<br />comment that contains <strong>bold</strong> string.',
    );
});

// Valid text that should match for user mentions
test('Test for user mention with @username@domain.com', () => {
    const testString = '@username@expensify.com';
    const resultString = '<mention-user>@username@expensify.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with @@username@domain.com', () => {
    const testString = '@@username@expensify.com';
    const resultString = '@<mention-user>@username@expensify.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with @phoneNumber', () => {
    const testString = '@+19728974297';
    const resultString = '<mention-user>@+19728974297@expensify.sms</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with bold style', () => {
    const testString = '*@username@expensify.com*';
    const resultString = '<strong><mention-user>@username@expensify.com</mention-user></strong>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with italic style', () => {
    const testString = '_@username@expensify.com_';
    const resultString = '<em><mention-user>@username@expensify.com</mention-user></em>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with heading1 style', () => {
    const testString = '# @username@expensify.com';
    const resultString = '<h1><mention-user>@username@expensify.com</mention-user></h1>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with strikethrough style', () => {
    const testString = '~@username@expensify.com~';
    const resultString = '<del><mention-user>@username@expensify.com</mention-user></del>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with @here', () => {
    const testString = '@here say hello to @newuser@expensify.com';
    const resultString = '<mention-here>@here</mention-here> say hello to <mention-user>@newuser@expensify.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

// Invalid text should not match for user mentions:
test('Test for user mention without leading whitespace', () => {
    const testString = 'hi...@username@expensify.com';
    const resultString = 'hi...@<a href="mailto:username@expensify.com">username@expensify.com</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with @username@expensify', () => {
    const testString = '@username@expensify';
    const resultString = '<mention-short>@username</mention-short><mention-short>@expensify</mention-short>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with valid email in the middle of a word', () => {
    const testString = 'hello username@expensify.com is my email';
    const resultString = 'hello <a href="mailto:username@expensify.com">username@expensify.com</a> is my email';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with invalid username', () => {
    const testString = '@ +19728974297 hey';
    const resultString = '@ +19728974297 hey';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with codefence style', () => {
    const testString = '```\n@username@expensify.com\n```';
    const resultString = '<pre>@username@expensify.com<br /></pre>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for room mention with codefence style', () => {
    const testString = '```\n#room\n```';
    const resultString = '<pre>#room<br /></pre>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with inlineCodeBlock style', () => {
    const testString = '`@username@expensify.com`';
    const resultString = '<code>@username@expensify.com</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with text with codefence style', () => {
    const testString = '```\nhi @username@expensify.com\n```';
    const resultString = '<pre>hi&#32;@username@expensify.com<br /></pre>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with text with inlineCodeBlock style', () => {
    const testString = '`hi @username@expensify.com`';
    const resultString = '<code>hi @username@expensify.com</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention without space or supported styling character', () => {
    const testString = 'hi@username@expensify.com';
    const resultString = 'hi@<a href="mailto:username@expensify.com">username@expensify.com</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention without space or supported styling character', () => {
    const testString = 'hi@here';
    const resultString = 'hi@here';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for user mention with user email includes underscores', () => {
    const testString = '@_concierge_@expensify.com';
    const resultString = '<mention-user>@_concierge_@expensify.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for @here mention with codefence style', () => {
    const testString = '```\n@here\n```';
    const resultString = '<pre>@here<br /></pre>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for @here mention with inlineCodeBlock style', () => {
    const testString = '`@here`';
    const resultString = '<code>@here</code>';
    expect(parser.replace(testString)).toBe(resultString);
});

describe('Tests for short mentions', () => {
    test('short mentions should work for @username', () => {
        const testString = '@johnny';
        const resultString = '<mention-short>@johnny</mention-short>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('short mentions should work for @firstname.lastname', () => {
        const testString = '@john.doe';
        const resultString = '<mention-short>@john.doe</mention-short>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('short mentions should work and not break @here after mention', () => {
        const testString = '@john.doe@here';
        const resultString = '<mention-short>@john.doe</mention-short><mention-here>@here</mention-here>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('short mentions should work for single character followed by dot', () => {
        const testString = '@j.doe';
        const resultString = '<mention-short>@j.doe</mention-short>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('short mentions should work for single character followed by dot', () => {
        const testString = '@j';
        const resultString = '<mention-short>@j</mention-short>';
        expect(parser.replace(testString)).toBe(resultString);
    });
});

// Examples that should match for here mentions:
test('Test for here mention with @here', () => {
    const testString = '@here';
    const resultString = '<mention-here>@here</mention-here>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for here mention with leading word and space', () => {
    const testString = 'hi all @here';
    const resultString = 'hi all <mention-here>@here</mention-here>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for here mention with @here in the middle of a word', () => {
    const testString = '@here how are you guys?';
    const resultString = '<mention-here>@here</mention-here> how are you guys?';
    expect(parser.replace(testString)).toBe(resultString);
});

// Examples that should not match for here mentions:
test('Test for here mention without leading whitespace', () => {
    const testString = 'hi...@here';
    const resultString = 'hi...@here';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for here mention with invalid username', () => {
    const testString = '@ here hey';
    const resultString = '@ here hey';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for @here mention with italic, bold and strikethrough styles', () => {
    const testString =
        '@here' +
        ' _@here_' +
        ' *@here*' +
        ' ~@here~' +
        ' [@here](google.com)' +
        ' @here_123' +
        ' @here_abc' +
        ' @here123' +
        ' @herea' +
        ' @hereabc' +
        ' @here abc' +
        ' @here*' +
        ' @here~' +
        ' @here#' +
        ' @here@' +
        ' @here$' +
        ' @here^' +
        ' @here(' +
        ' @here.' +
        ' @here!' +
        ' @here?';

    const resultString =
        '<mention-here>@here</mention-here>' +
        ' <em><mention-here>@here</mention-here></em>' +
        ' <strong><mention-here>@here</mention-here></strong>' +
        ' <del><mention-here>@here</mention-here></del>' +
        ' <a href="https://google.com" target="_blank" rel="noreferrer noopener">@here</a>' +
        ' @here_123' +
        ' @here_abc' +
        ' @here123' +
        ' @herea' +
        ' @hereabc' +
        ' <mention-here>@here</mention-here> abc' +
        ' <mention-here>@here</mention-here>*' +
        ' <mention-here>@here</mention-here>~' +
        ' <mention-here>@here</mention-here>#' +
        ' <mention-here>@here</mention-here>@' +
        ' <mention-here>@here</mention-here>$' +
        ' <mention-here>@here</mention-here>^' +
        ' <mention-here>@here</mention-here>(' +
        ' <mention-here>@here</mention-here>.' +
        ' <mention-here>@here</mention-here>!' +
        ' <mention-here>@here</mention-here>?';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for @here mention without space or supported styling character', () => {
    const testString = 'hi@username@expensify.com';
    const resultString = 'hi@<a href="mailto:username@expensify.com">username@expensify.com</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test user mention and here mention, which are concatenated without space', () => {
    let testString = '@test.example+2@gmail.com@here';
    let resultString = '<mention-user>@test.example+2@gmail.com</mention-user><mention-here>@here</mention-here>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here@test.example+2@gmail.com';
    resultString = '<mention-here>@here</mention-here><mention-user>@test.example+2@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@test.example+2@gmail.com@test.example+2@gmail.com';
    resultString = '<mention-user>@test.example+2@gmail.com</mention-user><mention-user>@test.example+2@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here@here@gmail.com';
    resultString = '<mention-here>@here</mention-here><mention-user>@here@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here@gmail.com@here';
    resultString = '<mention-user>@here@gmail.com</mention-user><mention-here>@here</mention-here>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here@here+1@gmail.com';
    resultString = '<mention-here>@here</mention-here><mention-user>@here+1@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here+1@gmail.com@here';
    resultString = '<mention-user>@here+1@gmail.com</mention-user><mention-here>@here</mention-here>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here@gmail.com@here@here@gmail.com';
    resultString = '<mention-user>@here@gmail.com</mention-user><mention-here>@here</mention-here><mention-user>@here@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here@gmail.com@here@here+1@gmail.com';
    resultString = '<mention-user>@here@gmail.com</mention-user><mention-here>@here</mention-here><mention-user>@here+1@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here+1@gmail.com@here@here+2@gmail.com';
    resultString = '<mention-user>@here+1@gmail.com</mention-user><mention-here>@here</mention-here><mention-user>@here+2@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '@here+1@gmail.com@here@here@here+2@gmail.com@here@here@gmail.com';
    resultString =
        '<mention-user>@here+1@gmail.com</mention-user><mention-here>@here</mention-here><mention-here>@here</mention-here><mention-user>@here+2@gmail.com</mention-user><mention-here>@here</mention-here><mention-user>@here@gmail.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for mention inside link and email markdown', () => {
    const testString =
        '[@username@expensify.com](expensify.com) ' +
        '[_@username@expensify.com_](expensify.com) ' +
        '[*@username@expensify.com*](expensify.com) ' +
        '[~@username@expensify.com~](expensify.com) ' +
        '[`@username@expensify.com`](expensify.com) ' +
        '[@here](expensify.com) ' +
        '[_@here_](expensify.com) ' +
        '[*@here*](expensify.com) ' +
        '[~@here~](expensify.com) ' +
        '[`@here`](expensify.com) ' +
        '[@username@expensify.com](username@expensify.com) ' +
        '[_@username@expensify.com_](username@expensify.com) ' +
        '[*@username@expensify.com*](username@expensify.com) ' +
        '[~@username@expensify.com~](username@expensify.com) ' +
        '[`@username@expensify.com`](username@expensify.com) ' +
        '[@here](username@expensify.com) ' +
        '[_@here_](username@expensify.com) ' +
        '[*@here*](username@expensify.com) ' +
        '[~@here~](username@expensify.com) ' +
        '[`@here`](username@expensify.com)';

    const resultString =
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener">@username@expensify.com</a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><em>@username@expensify.com</em></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><strong>@username@expensify.com</strong></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><del>@username@expensify.com</del></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><code>@username@expensify.com</code></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener">@here</a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><em>@here</em></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><strong>@here</strong></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><del>@here</del></a> ' +
        '<a href="https://expensify.com" target="_blank" rel="noreferrer noopener"><code>@here</code></a> ' +
        '<a href="mailto:username@expensify.com">@username@expensify.com</a> ' +
        '<a href="mailto:username@expensify.com"><em>@username@expensify.com</em></a> ' +
        '<a href="mailto:username@expensify.com"><strong>@username@expensify.com</strong></a> ' +
        '<a href="mailto:username@expensify.com"><del>@username@expensify.com</del></a> ' +
        '<a href="mailto:username@expensify.com"><code>@username@expensify.com</code></a> ' +
        '<a href="mailto:username@expensify.com">@here</a> ' +
        '<a href="mailto:username@expensify.com"><em>@here</em></a> ' +
        '<a href="mailto:username@expensify.com"><strong>@here</strong></a> ' +
        '<a href="mailto:username@expensify.com"><del>@here</del></a> ' +
        '<a href="mailto:username@expensify.com"><code>@here</code></a>';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Skip rendering invalid markdown', () => {
    let testString = '_*test_*';
    expect(parser.replace(testString)).toBe('<em>*test</em>*');

    testString = '*_test*_';
    expect(parser.replace(testString)).toBe('*<em>test*</em>');

    testString = '~*test~*';
    expect(parser.replace(testString)).toBe('~<strong>test~</strong>');

    testString = '> *This is multiline\nbold text*';
    expect(parser.replace(testString)).toBe('<blockquote>*This is multiline</blockquote>bold text*');
});

test('Test for email with test+1@gmail.com@gmail.com', () => {
    const testString = 'test+1@gmail.com@gmail.com';
    const resultString = '<a href="mailto:test+1@gmail.com">test+1@gmail.com</a><mention-short>@gmail.com</mention-short>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for email with test@gmail.com@gmail.com', () => {
    const testString = 'test@gmail.com@gmail.com';
    const resultString = '<a href="mailto:test@gmail.com">test@gmail.com</a><mention-short>@gmail.com</mention-short>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for email with test@here@gmail.com', () => {
    const testString = 'test@here@gmail.com';
    const resultString = 'test@<a href="mailto:here@gmail.com">here@gmail.com</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test for email with test+1@here@gmail.com', () => {
    const testString = 'test+1@here@gmail.com';
    const resultString = 'test+1@<a href="mailto:here@gmail.com">here@gmail.com</a>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test user mention with @here@here.com', () => {
    const testString = '@here@here.com';
    const resultString = '<mention-user>@here@here.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test user mention with @abc_@here.com', () => {
    const testString = '@abc_@here.com';
    const resultString = '<mention-user>@abc_@here.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test user mention with @here_@here.com', () => {
    const testString = '@here_@here.com';
    const resultString = '<mention-user>@here_@here.com</mention-user>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test here mention with @here_@here_.com', () => {
    const testString = '@here_@here_.com';
    const resultString = '<mention-here>@here</mention-here><em><mention-here>@here</mention-here></em>.com';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test here mention with @here@', () => {
    const testString = '@here@';
    const resultString = '<mention-here>@here</mention-here>@';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test here mention with @here@here', () => {
    const testString = '@here@here';
    const resultString = '<mention-here>@here</mention-here><mention-here>@here</mention-here>';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test link with code fence inside the alias text part', () => {
    const testString = '[\n```\ncode\n```](google.com) ' + '[test\n```\ncode\n``` test](google.com)';

    const resultString =
        '[<br /><pre>code<br /></pre>](<a href="https://google.com" target="_blank" rel="noreferrer noopener">google.com</a>) ' +
        '[test<br /><pre>code<br /></pre> test](<a href="https://google.com" target="_blank" rel="noreferrer noopener">google.com</a>)';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test link with header before the alias multiline text part', () => {
    const testString = '# [google\ngoogle\ngoogle](https://google.com)';

    const resultString = '<h1>[google</h1>google<br />google](<a href="https://google.com" target="_blank" rel="noreferrer noopener">https://google.com</a>)';
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test nested link', () => {
    let testString = `> example.com`;
    let resultString = `<blockquote><a href="https://example.com" target="_blank" rel="noreferrer noopener">example.com</a></blockquote>`;
    expect(parser.replace(testString)).toBe(resultString);

    testString = `# example.com`;
    resultString = `<h1><a href="https://example.com" target="_blank" rel="noreferrer noopener">example.com</a></h1>`;
    expect(parser.replace(testString)).toBe(resultString);
});

test('Test strikethrough with multiple tilde characters', () => {
    let testString = '~~~hello~~~';
    expect(parser.replace(testString)).toBe('~~<del>hello</del>~~');

    testString = '~~~~';
    expect(parser.replace(testString)).toBe('~~~~');
});

test('Test strikethrough with link with URL that contains tilde', () => {
    let testString = '~[Example Link](https://example.com/?example=~ex)~';
    expect(parser.replace(testString)).toBe('<del><a href="https://example.com/?example=~ex" target="_blank" rel="noreferrer noopener">Example Link</a></del>');

    testString = '~[Example Link](https://example.com/?~example=~~~ex~)~';
    expect(parser.replace(testString)).toBe('<del><a href="https://example.com/?~example=~~~ex~" target="_blank" rel="noreferrer noopener">Example Link</a></del>');
});

test('Linebreak between end of text and start of code block should be remained', () => {
    const testCases = [
        {
            testString: '```\ncode1\n```\ntext\n```\ncode2\n```',
            resultString: '<pre>code1<br /></pre>text<br /><pre>code2<br /></pre>',
        },
        {
            testString: 'text\n```\ncode\n```',
            resultString: 'text<br /><pre>code<br /></pre>',
        },
        {
            testString: '|\n```\ncode\n```',
            resultString: '|<br /><pre>code<br /></pre>',
        },
        {
            testString: 'text1```\ncode\n```text2',
            resultString: 'text1&#x60;&#x60;&#x60;<br />code<br />&#x60;&#x60;&#x60;text2',
        },
        {
            testString: 'text1 ```\n code \n``` text2',
            resultString: 'text1 &#x60;&#x60;&#x60;<br /> code <br />&#x60;&#x60;&#x60; text2',
        },
        {
            testString: 'text1\n```\ncode\n```\ntext2',
            resultString: 'text1<br /><pre>code<br /></pre>text2',
        },
        {
            testString: 'text1\n```\n code \n```\ntext2',
            resultString: 'text1<br /><pre>&#32;code&#32;<br /></pre>text2',
        },
        {
            testString: 'text1\n```\n\ncode\n```\ntext2',
            resultString: 'text1<br /><pre><br />code<br /></pre>text2',
        },
        {
            testString: 'text1\n```\n\ncode\n\n```\ntext2',
            resultString: 'text1<br /><pre><br />code<br /><br /></pre>text2',
        },
        {
            testString: 'text1\n```\n\n\ncode\n\n```\ntext2',
            resultString: 'text1<br /><pre><br /><br />code<br /><br /></pre>text2',
        },
        {
            testString: 'text1\n```\n\ncode\n\n\n```\ntext2',
            resultString: 'text1<br /><pre><br />code<br /><br /><br /></pre>text2',
        },
    ];
    for (const {testString, resultString} of testCases) {
        expect(parser.replace(testString)).toBe(resultString);
    }
});

test('Test autoEmail with markdown of <pre>, <code>, <a>, <mention-user> and <em> tag', () => {
    const testString =
        '`code`test@gmail.com\n' +
        '```\ncode block\n``` test@gmail.com ' +
        '[Google](https://google.com)test@gmail.com ' +
        '_test@gmail.com_ ' +
        '_test\n\ntest@gmail.com_ ' +
        '`test@expensify.com`\n' +
        '```\ntest@expensify.com\n```\n' +
        '@test@expensify.com ' +
        '_@username@expensify.com_ ' +
        '[https://staging.new.expensify.com/details/test@expensify.com](https://staging.new.expensify.com/details/test@expensify.com) ' +
        '[test italic style wrap email _test@gmail.com_ inside a link](https://google.com) ';

    const resultString =
        '<code>code</code><a href="mailto:test@gmail.com">test@gmail.com</a><br />' +
        '<pre>code&#32;block<br /></pre> <a href="mailto:test@gmail.com">test@gmail.com</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">Google</a><a href="mailto:test@gmail.com">test@gmail.com</a> ' +
        '<em><a href="mailto:test@gmail.com">test@gmail.com</a></em> ' +
        '<em>test<br /><br /><a href="mailto:test@gmail.com">test@gmail.com</a></em> ' +
        '<code>test@expensify.com</code><br />' +
        '<pre>test@expensify.com<br /></pre>' +
        '<mention-user>@test@expensify.com</mention-user> ' +
        '<em><mention-user>@username@expensify.com</mention-user></em> ' +
        '<a href="https://staging.new.expensify.com/details/test@expensify.com" target="_blank" rel="noreferrer noopener">https://staging.new.expensify.com/details/test@expensify.com</a> ' +
        '<a href="https://google.com" target="_blank" rel="noreferrer noopener">test italic style wrap email <em>test@gmail.com</em> inside a link</a> ';

    expect(parser.replace(testString)).toBe(resultString);
});

test('Mention', () => {
    let testString = '@user@domain.com';
    expect(parser.replace(testString)).toBe('<mention-user>@user@domain.com</mention-user>');

    testString = '@USER@DOMAIN.COM';
    expect(parser.replace(testString)).toBe('<mention-user>@USER@DOMAIN.COM</mention-user>');

    testString = '@USER@domain.com';
    expect(parser.replace(testString)).toBe('<mention-user>@USER@domain.com</mention-user>');

    testString = '@user@DOMAIN.com';
    expect(parser.replace(testString)).toBe('<mention-user>@user@DOMAIN.com</mention-user>');
});

describe('when should keep raw input flag is enabled', () => {
    test('quote without space', () => {
        const quoteTestStartString = '> Hello world';
        const quoteTestReplacedString = '<blockquote> Hello world</blockquote>';

        expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
    });

    test('quote with single space', () => {
        const quoteTestStartString = '> Hello world';
        const quoteTestReplacedString = '<blockquote> Hello world</blockquote>';

        expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
    });

    test('quote with multiple spaces', () => {
        const quoteTestStartString = '>     Hello world';
        const quoteTestReplacedString = '<blockquote>     Hello world</blockquote>';

        expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
    });

    test('multiple quotes', () => {
        const quoteTestStartString = '> Hello my\n> beautiful\n> world\n';
        const quoteTestReplacedString = '<blockquote> Hello my</blockquote>\n<blockquote> beautiful</blockquote>\n<blockquote> world</blockquote>\n';

        expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
    });

    test('separate blockqoutes', () => {
        const quoteTestStartString = '> Lorem ipsum\ndolor\n> sit amet';
        const quoteTestReplacedString = '<blockquote> Lorem ipsum</blockquote>\ndolor\n<blockquote> sit amet</blockquote>';

        expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
    });

    describe('nested heading in blockquote', () => {
        test('without spaces', () => {
            const quoteTestStartString = '> # Hello world';
            const quoteTestReplacedString = '<blockquote> <h1>Hello world</h1></blockquote>';

            expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
        });

        test('with single space', () => {
            const quoteTestStartString = '> # Hello world';
            const quoteTestReplacedString = '<blockquote> <h1>Hello world</h1></blockquote>';

            expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
        });

        test('with multiple spaces after #', () => {
            const quoteTestStartString = '> #    Hello world';
            const quoteTestReplacedString = '<blockquote> <h1>   Hello world</h1></blockquote>';

            expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
        });
    });

    describe('trailing whitespace after blockquote', () => {
        test('nothing', () => {
            const quoteTestStartString = '> Hello world!';
            const quoteTestReplacedString = '<blockquote> Hello world!</blockquote>';

            expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
        });

        test('space', () => {
            const quoteTestStartString = '> Hello world ';
            const quoteTestReplacedString = '<blockquote> Hello world </blockquote>';

            expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
        });

        test('newline', () => {
            const quoteTestStartString = '> Hello world\n';
            const quoteTestReplacedString = '<blockquote> Hello world</blockquote>\n';

            expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
        });
    });

    test('quote with other markdowns', () => {
        const quoteTestStartString = '> This is a *quote* that started on a new line.\nHere is a >quote that did not\n```\nhere is a codefenced quote\n>it should not be quoted\n```';
        const quoteTestReplacedString =
            '<blockquote> This is a <strong>quote</strong> that started on a new line.</blockquote>\nHere is a &gt;quote that did not\n<pre>\nhere&#32;is&#32;a&#32;codefenced&#32;quote\n&gt;it&#32;should&#32;not&#32;be&#32;quoted\n</pre>';

        expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
    });

    test('codeBlock with newlines', () => {
        const quoteTestStartString = '```\nhello world\n```';
        const quoteTestReplacedString = '<pre>\nhello&#32;world\n</pre>';

        expect(parser.replace(quoteTestStartString, {shouldKeepRawInput: true})).toBe(quoteTestReplacedString);
    });

    describe('links with raw data attributes', () => {
        test('autoLink', () => {
            const testString = 'google.com';
            const resultString = '<a href="https://google.com" data-raw-href="google.com" data-link-variant="auto" target="_blank" rel="noreferrer noopener">google.com</a>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });

        test('labeled link', () => {
            const testString = '[Google](google.com)';
            const resultString = '<a href="https://google.com" data-raw-href="google.com" data-link-variant="labeled" target="_blank" rel="noreferrer noopener">Google</a>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });
    });

    describe('mails with raw data attributes', () => {
        test('autoMail', () => {
            const testString = 'mail@mail.com';
            const resultString = '<a href="mailto:mail@mail.com" data-raw-href="mail@mail.com" data-link-variant="auto">mail@mail.com</a>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });

        test('labeled mail', () => {
            const testString = '[mail](mailto:mail@mail.com)';
            const resultString = '<a href="mailto:mail@mail.com" data-raw-href="mailto:mail@mail.com" data-link-variant="labeled">mail</a>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });

        test('labeled mail with styled label', () => {
            const testString = '[*mail*](mailto:mail@mail.com)';
            const resultString = '<a href="mailto:mail@mail.com" data-raw-href="mailto:mail@mail.com" data-link-variant="labeled"><strong>mail</strong></a>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });

        test('user mention from invalid phone number', () => {
            const testString = '@+1234567890';
            const resultString = '@+1234567890';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });

        test('user mention from valid phone number', () => {
            const testString = '@+15005550006';
            const resultString = '<mention-user>@+15005550006</mention-user>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });
    });

    describe('inline code blocks', () => {
        test('empty content', () => {
            const testString = '``';
            const resultString = '&#x60;&#x60;';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });
        test('single whitespace as a content', () => {
            const testString = '` `';
            const resultString = '<code> </code>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });
        test('multiple whitespaces as a content', () => {
            const testString = '`     `';
            const resultString = '<code>     </code>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });
        test('text content', () => {
            const testString = 'hello `world`';
            const resultString = 'hello <code>world</code>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });
        test('text and whitespaces as a content', () => {
            const testString = '` hello   world `';
            const resultString = '<code> hello   world </code>';
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
        });
    });
});

test('Test code fence within inline code', () => {
    let testString = 'Hello world `(```\ntest\n```)` Hello world';
    expect(parser.replace(testString)).toBe('Hello world <code>(</code>&#x60;&#x60;<br />test<br />&#x60;&#x60;<code>)</code> Hello world');

    testString = 'Hello world `(```\ntest\ntest\n```)` Hello world';
    expect(parser.replace(testString)).toBe('Hello world <code>(</code>&#x60;&#x60;<br />test<br />test<br />&#x60;&#x60;<code>)</code> Hello world');

    testString = 'Hello world ```\n(`test`)\n``` Hello world';
    expect(parser.replace(testString)).toBe('Hello world &#x60;&#x60;&#x60;<br />(<code>test</code>)<br />&#x60;&#x60;&#x60; Hello world');

    testString = 'Hello world `test`space```\nblock\n``` Hello world';
    expect(parser.replace(testString)).toBe('Hello world <code>test</code>space&#x60;&#x60;&#x60;<br />block<br />&#x60;&#x60;&#x60; Hello world');

    testString = 'Hello world ```\nblock\n```space`test` Hello world';
    expect(parser.replace(testString)).toBe('Hello world &#x60;&#x60;&#x60;<br />block<br />&#x60;&#x60;<code>space</code>test&#x60; Hello world');

    testString = 'Hello world `\n```\nblock\n```\n` space`test` Hello world';
    expect(parser.replace(testString)).toBe('Hello world &#x60;<br /><pre>block<br /></pre><code> space</code>test&#x60; Hello world');
});

test('Test italic/bold/strikethrough markdown to keep consistency', () => {
    let testString = '_This_is_italic_test_';
    let resultString = '<em>This_is_italic_test</em>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '*This*is*bold*test*';
    resultString = '<strong>This*is*bold*test</strong>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '~This~is~strikethrough~test~';
    resultString = '<del>This~is~strikethrough~test</del>';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '_This_is_italic_test____';
    resultString = '<em>This_is_italic_test</em>___';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '*This*is*bold*test****';
    resultString = '<strong>This*is*bold*test</strong>***';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '~This~is~strikethrough~test~~~~';
    resultString = '<del>This~is~strikethrough~test</del>~~~';
    expect(parser.replace(testString)).toBe(resultString);

    testString = '_**bold**_*bold*';
    resultString = '<em>*<strong>bold</strong>*</em><strong>bold</strong>';
    expect(parser.replace(testString)).toBe(resultString);
});

describe('multi-level blockquote', () => {
    test('test max level of blockquote (3)', () => {
        const quoteTestStartString = '>>>>> Hello world';
        const quoteTestReplacedString = '<blockquote><blockquote><blockquote>&gt;&gt; Hello world</blockquote></blockquote></blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });
    test('multi-level blockquote with single space', () => {
        const quoteTestStartString = '>>> Hello world';
        const quoteTestReplacedString = '<blockquote><blockquote><blockquote>Hello world</blockquote></blockquote></blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });
    test('multi-level blockquote with multiple spaces', () => {
        const quoteTestStartString = '>  >   >      Hello world';
        const quoteTestReplacedString = '<blockquote> &gt;   &gt;      Hello world</blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });

    test('multi-level blockquote with mixed spaces', () => {
        const quoteTestStartString = '>  > >   Hello world';
        const quoteTestReplacedString = '<blockquote> &gt; &gt;   Hello world</blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });

    test('multi-level blockquote with diffrent syntax', () => {
        const quoteTestStartString = '>> _Hello_ *world*';
        const quoteTestReplacedString = '<blockquote><blockquote><em>Hello</em> <strong>world</strong></blockquote></blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });

    test('multi-level blockquote with nested heading', () => {
        const quoteTestStartString = '>> # Hello world';
        const quoteTestReplacedString = '<blockquote><blockquote><h1>Hello world</h1></blockquote></blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });

    test('multiline multi-level blockquote', () => {
        const quoteTestStartString = '>> Hello my\n>> beautiful\n>> world\n';
        const quoteTestReplacedString = '<blockquote><blockquote>Hello my<br />beautiful<br />world</blockquote></blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });

    test('multiline blockquote with diffrent levels', () => {
        const quoteTestStartString = '>>> Hello my\n>> beautiful\n> world\n';
        const quoteTestReplacedString = '<blockquote><blockquote><blockquote>Hello my</blockquote>beautiful</blockquote>world</blockquote>';

        expect(parser.replace(quoteTestStartString)).toBe(quoteTestReplacedString);
    });
});

describe('Video markdown conversion to html tag', () => {
    test('Single video with source', () => {
        const testString = '![test](https://example.com/video.mp4)';
        const resultString = '<video data-expensify-source="https://example.com/video.mp4" >test</video>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Text containing videos', () => {
        const testString = 'A video of a banana: ![banana](https://example.com/banana.mp4) a video without name: !(https://example.com/developer.mp4)';
        const resultString =
            'A video of a banana: <video data-expensify-source="https://example.com/banana.mp4" >banana</video> a video without name: <video data-expensify-source="https://example.com/developer.mp4" ></video>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Video with raw data attributes', () => {
        const testString = '![test](https://example.com/video.mp4)';
        const resultString = '<video data-expensify-source="https://example.com/video.mp4" data-raw-href="https://example.com/video.mp4" data-link-variant="labeled" >test</video>';
        expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
    });

    test('Single video with extra cached attributes with videoAttributeCache', () => {
        const testString = '![test](https://example.com/video.mp4)';
        const resultString = '<video data-expensify-source="https://example.com/video.mp4" data-expensify-height="100" data-expensify-width="100">test</video>';
        expect(
            parser.replace(testString, {
                extras: {
                    videoAttributeCache: {
                        'https://example.com/video.mp4': 'data-expensify-height="100" data-expensify-width="100"',
                    },
                },
            }),
        ).toBe(resultString);
    });

    test('Single video with extra cached attributes with mediaAttributeCache', () => {
        const testString = '![test](https://example.com/video.mp4)';
        const resultString = '<video data-expensify-source="https://example.com/video.mp4" data-expensify-height="100" data-expensify-width="100">test</video>';
        expect(
            parser.replace(testString, {
                extras: {
                    mediaAttributeCache: {
                        'https://example.com/video.mp4': 'data-expensify-height="100" data-expensify-width="100"',
                    },
                },
            }),
        ).toBe(resultString);
    });

    test('Text containing image and video', () => {
        const testString = 'An image of a banana: ![banana](https://example.com/banana.png) and a video of a banana: ![banana](https://example.com/banana.mp4)';
        const resultString =
            'An image of a banana: <img src="https://example.com/banana.png" alt="banana" /> and a video of a banana: <video data-expensify-source="https://example.com/banana.mp4" >banana</video>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('with alt text containing markdown', () => {
        const testString = '![# fake-heading *bold* _italic_ ~strike~ [:-)]](https://example.com/video.mp4)';
        const resultString = '<video data-expensify-source="https://example.com/video.mp4" ># fake-heading *bold* _italic_ ~strike~ [:-)]</video>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('inline code in alt', () => {
        const testString = '![`code`](https://example.com/video.mp4)';
        const resultString = '<video data-expensify-source="https://example.com/video.mp4" >&#x60;code&#x60;</video>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('blockquote in alt', () => {
        const testString = '![```test```](https://example.com/video.mp4)';
        const resultString = '<video data-expensify-source="https://example.com/video.mp4" >&#x60;&#x60;&#x60;test&#x60;&#x60;&#x60;</video>';
        expect(parser.replace(testString)).toBe(resultString);
    });
});

describe('Image markdown conversion to html tag', () => {
    describe('Images next to other markdown', () => {
        const link = (href, content) => `<a href="${href}" target="_blank" rel="noreferrer noopener">${content}</a>`;

        test.each([
            [
                'linked image whose URL has a query string',
                '[![test](https://example.com/image.png?w=1)](https://example.com/page)',
                link('https://example.com/page', '<img src="https://example.com/image.png?w=1" alt="test" />'),
            ],
            [
                'linked image whose URL has a fragment',
                '[![test](https://example.com/image.png#top)](https://example.com/page)',
                link('https://example.com/page', '<img src="https://example.com/image.png#top" alt="test" />'),
            ],
            [
                'linked image whose link has parentheses',
                '[![test](https://example.com/image.png?w=1)](https://example.com/page(2))',
                link('https://example.com/page(2)', '<img src="https://example.com/image.png?w=1" alt="test" />'),
            ],
            [
                'linked image whose query string has balanced parentheses and brackets',
                '[![test](https://example.com/image.png?w=(1)&f[]=2)](https://example.com/page)',
                link('https://example.com/page', '<img src="https://example.com/image.png?w=(1)&amp;f[]=2" alt="test" />'),
            ],
            [
                'adjacent images without a query string',
                '!(https://example.com/1.png)!(https://example.com/2.png)',
                '<img src="https://example.com/1.png" /><img src="https://example.com/2.png" />',
            ],
            [
                'adjacent images with a query string',
                '![a](https://example.com/1.png?w=1)![b](https://example.com/2.png?w=2)',
                '<img src="https://example.com/1.png?w=1" alt="a" /><img src="https://example.com/2.png?w=2" alt="b" />',
            ],
            [
                'image followed by a link',
                '![test](https://example.com/image.png?w=1)[page](https://example.com/page)',
                `<img src="https://example.com/image.png?w=1" alt="test" />${link('https://example.com/page', 'page')}`,
            ],
            [
                'image followed by a video',
                '![image](https://example.com/image.png?w=1)![video](https://example.com/video.mp4)',
                '<img src="https://example.com/image.png?w=1" alt="image" /><video data-expensify-source="https://example.com/video.mp4" >video</video>',
            ],
            [
                'adjacent videos',
                '![a](https://example.com/1.mp4)![b](https://example.com/2.mp4)',
                '<video data-expensify-source="https://example.com/1.mp4" >a</video><video data-expensify-source="https://example.com/2.mp4" >b</video>',
            ],
        ])('%s', (_name, testString, resultString) => {
            expect(parser.replace(testString)).toBe(resultString);
        });

        test('raw data attributes contain only the URL of each linked image', () => {
            const testString = '[!(https://example.com/1.png?w=1)](https://example.com/a)[!(https://example.com/2.png?w=2)](https://example.com/b)';
            const rawLink = (href, content) => `<a href="${href}" data-raw-href="${href}" data-link-variant="labeled" target="_blank" rel="noreferrer noopener">${content}</a>`;
            const rawImage = (src) => `<img src="${src}" data-raw-href="${src}" data-link-variant="auto" />`;
            expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(
                rawLink('https://example.com/a', rawImage('https://example.com/1.png?w=1')) + rawLink('https://example.com/b', rawImage('https://example.com/2.png?w=2')),
            );
        });

        test('pasted receipt with adjacent linked images keeps every image and link', () => {
            const html =
                '<a href="https://example.com/receipt?rating=positive"><img src="https://example.com/good.png?width=168&canvas=168,168" alt=""></a>' +
                '<a href="https://example.com/receipt?rating=negative"><img src="https://example.com/bad.png?width=168&canvas=168,168" alt=""></a>';
            expect(parser.replace(parser.htmlToMarkdown(html))).toBe(
                link('https://example.com/receipt?rating=positive', '<img src="https://example.com/good.png?width=168&amp;canvas=168,168" />') +
                    link('https://example.com/receipt?rating=negative', '<img src="https://example.com/bad.png?width=168&amp;canvas=168,168" />'),
            );
        });
    });

    test('Single image with alt text', () => {
        const testString = '![test](https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" alt="test" />';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Single image with empty alt text', () => {
        const testString = '![](https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" />';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Single image short syntax without alt text', () => {
        const testString = '!(https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" />';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Text containing images', () => {
        const testString = 'An image of a banana: ![banana](https://example.com/banana.png) an image without alt: !(https://example.com/developer.png)';
        const resultString = 'An image of a banana: <img src="https://example.com/banana.png" alt="banana" /> an image without alt: <img src="https://example.com/developer.png" />';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Image with alt text containing markdown', () => {
        const testString = '![# fake-heading *bold* _italic_ ~strike~ [:-)]](https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" alt="# fake-heading *bold* _italic_ ~strike~ [:-)]" />';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Text containing image and autolink', () => {
        const testString = 'An autolink: example.com before an image of a banana: ![banana](https://example.com/banana.png), another autolink: example.com after the image';
        const resultString =
            'An autolink: <a href="https://example.com" target="_blank" rel="noreferrer noopener">example.com</a> before an image of a banana: <img src="https://example.com/banana.png" alt="banana" />, another autolink: <a href="https://example.com" target="_blank" rel="noreferrer noopener">example.com</a> after the image';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Image with raw data attributes', () => {
        const testString = '![test](https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" alt="test" data-raw-href="https://example.com/image.png" data-link-variant="labeled" />';
        expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
    });

    test('Single short syntax image with raw data attributes', () => {
        const testString = '!(https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" data-raw-href="https://example.com/image.png" data-link-variant="auto" />';
        expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
    });

    test('Image with invalid url should remain unchanged', () => {
        const testString = '![test](invalid)';
        expect(parser.replace(testString)).toBe(testString);
    });

    test('Trying to pass additional attributes should not create an <img>', () => {
        const testString = '![test](https://example.com/image.png "title" class="image")';

        // It seems the autolink rule is applied. We might need to update this test if the  autolink rule is changed
        // Ideally this test should return the same string as the input, or an <img> tag with the alt attribute set to
        // "test" and no other attributes
        const resultString =
            '![test](<a href="https://example.com/image.png" target="_blank" rel="noreferrer noopener">https://example.com/image.png</a> &quot;title&quot; class=&quot;image&quot;)';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('Trying to inject additional attributes should not work', () => {
        const testString = '![test" onerror="alert(\'xss\')](https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" alt="test&quot; onerror=&quot;alert(&#x27;xss&#x27;)" />';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('No html inside the src attribute', () => {
        const testString = '![`code`](https://example.com/image.png)';
        const resultString = '<img src="https://example.com/image.png" alt="&#x60;code&#x60;" />';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('No html inside the alt attribute - pre tag', () => {
        const testString = '![```code```](https://example.com/image.png)';
        const resultString =
            '<img src="https://example.com/image.png" alt="&#x60;&#x60;&#x60;code&#x60;&#x60;&#x60;" data-raw-href="https://example.com/image.png" data-link-variant="labeled" />';
        expect(parser.replace(testString, {shouldKeepRawInput: true})).toBe(resultString);
    });

    test('Single image with extra cached attributes using mediaAttributeCache', () => {
        const testString = '![test](https://example.com/image.jpg)';
        const resultString = '<img src="https://example.com/image.jpg" alt="test" data-expensify-height="100" data-expensify-width="100"/>';
        expect(
            parser.replace(testString, {
                extras: {
                    mediaAttributeCache: {
                        'https://example.com/image.jpg': 'data-expensify-height="100" data-expensify-width="100"',
                    },
                },
            }),
        ).toBe(resultString);
    });

    test('Single image with extra cached attributes using videAttributeCache', () => {
        const testString = '![test](https://example.com/image.jpg)';
        const resultString = '<img src="https://example.com/image.jpg" alt="test" data-expensify-height="100" data-expensify-width="100"/>';
        expect(
            parser.replace(testString, {
                extras: {
                    videoAttributeCache: {
                        'https://example.com/image.jpg': 'data-expensify-height="100" data-expensify-width="100"',
                    },
                },
            }),
        ).toBe(resultString);
    });
});

describe('room mentions', () => {
    test('simple room mention', () => {
        const testString = '#room';
        const resultString = '<mention-report>#room</mention-report>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with leading word and space', () => {
        const testString = 'hi all #room';
        const resultString = 'hi all <mention-report>#room</mention-report>';
        expect(parser.replace(testString)).toBe(resultString);
    });
    test('room mention with : as leading character', () => {
        const testString = ':#room';
        const resultString = ':<mention-report>#room</mention-report>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with leading word and no space', () => {
        const testString = 'hi all#room';
        const resultString = 'hi all#room';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with space between hash and room name', () => {
        const testString = '# room';
        const resultString = '<h1>room</h1>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with markdown syntax before the # prefix', () => {
        const testString = 'hello *#room';
        const resultString = 'hello *<mention-report>#room</mention-report>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test("room mention shouldn't be parsed when rule is disabled", () => {
        const testString = '*hello* @user@mail.com in #room!';
        const resultString = '<strong>hello</strong> <mention-user>@user@mail.com</mention-user> in #room!';
        const disabledRules = ['reportMentions'];
        expect(parser.replace(testString, {disabledRules})).toBe(resultString);
    });

    test('room mention with italic, bold and strikethrough styles', () => {
        const testString =
            '#room' +
            ' _#room_' +
            ' *#room*' +
            ' ~#room~' +
            ' [#room](google.com)' +
            ' #room abc' +
            ' #room*' +
            ' #room~' +
            ' #room#' +
            ' #room@' +
            ' #room$' +
            ' #room^' +
            ' #room(' +
            ' #room.' +
            ' #room!' +
            ' #room?';

        const resultString =
            '<mention-report>#room</mention-report>' +
            ' <em><mention-report>#room</mention-report></em>' +
            ' <strong><mention-report>#room</mention-report></strong>' +
            ' <del><mention-report>#room</mention-report></del>' +
            ' <a href="https://google.com" target="_blank" rel="noreferrer noopener">#room</a>' +
            ' <mention-report>#room</mention-report> abc' +
            ' <mention-report>#room</mention-report>*' +
            ' <mention-report>#room</mention-report>~' +
            ' <mention-report>#room</mention-report>#' +
            ' <mention-report>#room</mention-report>@' +
            ' <mention-report>#room</mention-report>$' +
            ' <mention-report>#room</mention-report>^' +
            ' <mention-report>#room</mention-report>(' +
            ' <mention-report>#room</mention-report>.' +
            ' <mention-report>#room</mention-report>!' +
            ' <mention-report>#room</mention-report>?';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention inside link should not be rendered', () => {
        const testString = '[#room](google.com)';
        const resultString = '<a href="https://google.com" target="_blank" rel="noreferrer noopener">#room</a>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with space inside link should not be rendered', () => {
        const testString = '[ #room](google.com/sub#111)';
        const resultString = '<a href="https://google.com/sub#111" target="_blank" rel="noreferrer noopener">#room</a>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention inside code block should not be rendered', () => {
        const testString = '```\n#room\n```';
        const resultString = '<pre>#room<br /></pre>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention without room name', () => {
        const testString = '#';
        const resultString = '#';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with numbers', () => {
        const testString = '#room123';
        const resultString = '<mention-report>#room123</mention-report>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with hyphens', () => {
        const testString = '#room-name';
        const resultString = '<mention-report>#room-name</mention-report>';
        expect(parser.replace(testString)).toBe(resultString);
    });

    test('room mention with hypens and numbers', () => {
        const testString = '#room-name123';
        const resultString = '<mention-report>#room-name123</mention-report>';
        expect(parser.replace(testString)).toBe(resultString);
    });
});

// VirtualCFO charts must preserve their VictoryChart markup during HTML/markdown conversion.
describe('VictoryChart round-trip', () => {
    const chart =
        '<VictoryChart domainPadding="20">' +
        "\n  <VictoryBar data=\"[ {x: 'Jan', y: 3}, {x: 'Feb', y: 5}, {x: 'Mar', y: 2}, {x: 'Apr', y: 7} ]\" />" +
        "\n  <VictoryLine data=\"[ {x: 'Jan', y: 1}, {x: 'Feb', y: 7}, {x: 'Mar', y: 3}, {x: 'Apr', y: 5} ]\" />" +
        '\n</VictoryChart>';

    test('htmlToMarkdown preserves the <VictoryChart> fragment verbatim', () => {
        expect(parser.htmlToMarkdown(chart)).toBe(chart);
    });

    test('markdown-to-html (replace) preserves the <VictoryChart> fragment for trusted input', () => {
        // Charts only ever originate from trusted server HTML, so replace is called with
        // shouldEscapeText: false. See the XSS test below for the user-typed (untrusted) path.
        expect(parser.replace(chart, {shouldEscapeText: false})).toBe(chart);
    });

    test('full round-trip htmlToMarkdown -> replace yields the original fragment', () => {
        const md = parser.htmlToMarkdown(chart);
        expect(parser.replace(md, {shouldEscapeText: false})).toBe(chart);
    });

    test('round-trip preserves chart when wrapped in surrounding narrative text', () => {
        const input = `Here's the spend trend: ${chart} See breakdown below.`;
        const md = parser.htmlToMarkdown(input);
        expect(md).toContain(chart);
        expect(md).toContain("Here's the spend trend:");
        expect(md).toContain('See breakdown below.');
    });

    test('round-trip handles lowercase tag names (react-native-render-html internal form)', () => {
        const lowercaseChart = '<victorychart><victorybar data="[{x: 1, y: 2}]" /></victorychart>';
        expect(parser.htmlToMarkdown(lowercaseChart)).toBe(lowercaseChart);
        expect(parser.replace(lowercaseChart, {shouldEscapeText: false})).toBe(lowercaseChart);
    });

    test('self-closing <VictoryChart /> survives round-trip', () => {
        expect(parser.htmlToMarkdown('<VictoryChart />')).toBe('<VictoryChart />');
        expect(parser.replace('<VictoryChart />', {shouldEscapeText: false})).toBe('<VictoryChart />');
    });

    test('every inner Victory tag is preserved when nested in <VictoryChart>', () => {
        const full =
            '<VictoryChart>' +
            '<VictoryLabel text="Monthly spend" />' +
            '<VictoryAxis tickValues="[1, 2, 3]" />' +
            '<VictoryBar data="[{x: 1, y: 10}]" />' +
            '<VictoryLine data="[{x: 1, y: 5}]" />' +
            '<VictoryPie data="[{x: \'a\', y: 1}]" />' +
            '<VictoryLegend data="[{name: \'a\'}]" />' +
            '<VictoryGroup horizontal="true" offset="18"><VictoryBar data="[]" /></VictoryGroup>' +
            '<VictoryTooltip />' +
            '</VictoryChart>';
        expect(parser.htmlToMarkdown(full)).toBe(full);
        expect(parser.replace(full, {shouldEscapeText: false})).toBe(full);
    });

    test('nested same-name tags (<VictoryGroup>) inside the chart survive intact', () => {
        const nested = '<VictoryChart>' + '<VictoryGroup offset="20"><VictoryGroup><VictoryBar data="[]" /></VictoryGroup></VictoryGroup>' + '</VictoryChart>';
        expect(parser.htmlToMarkdown(nested)).toBe(nested);
        expect(parser.replace(nested, {shouldEscapeText: false})).toBe(nested);
    });

    test('multiple charts in one message each survive the round-trip', () => {
        const input = `${chart} divider ${chart}`;
        expect(parser.htmlToMarkdown(input)).toBe(input);
    });

    test('user-typed chart markup is escaped, not passed through (XSS guard)', () => {
        // shouldEscapeText defaults to true: untrusted input must not bypass escaping via a chart tag.
        const malicious = '<VictoryChart><img src=x onerror="alert(1)"></VictoryChart>';
        const result = parser.replace(malicious);
        expect(result).not.toContain('<img');
        expect(result).not.toContain('<VictoryChart>');
        expect(result).toContain('&lt;VictoryChart&gt;');
    });

    test('replace still escapes unrelated user-typed HTML', () => {
        expect(parser.replace('<script>alert(1)</script>')).toBe('&lt;script&gt;alert(1)&lt;/script&gt;');
    });

    test('markdown rules around a chart still apply (trusted input)', () => {
        const input = `*bold* ${chart} _italic_`;
        expect(parser.replace(input, {shouldEscapeText: false})).toBe(`<strong>bold</strong> ${chart} <em>italic</em>`);
    });

    test('htmlToText emits [chart] for <VictoryChart> (notification fallback per R1.2)', () => {
        expect(parser.htmlToText(chart)).toBe('[chart]');
        expect(parser.htmlToText('<VictoryChart />')).toBe('[chart]');
    });

    test('narrative text adjacent to a chart is never corrupted by placeholder restoration', () => {
        // The internal placeholder is NUL-sentinel wrapped, so no string a user can type collides with it.
        const input = `prior text ${chart} trailing text`;
        const md = parser.htmlToMarkdown(input);
        expect(md).toBe(input);
    });

    const html = `<victorychart domain="{x: [0.5, 12.5], y: [0, 2000]}" domainpadding="{x: 18, y: 0}" height="430" width="680" padding="{top: 126, bottom: 108, left: 96, right: 32}" style="{parent: { backgroundColor: '#F7F2EF', borderRadius: 16, width: '100%', maxWidth: 680}}"><victorylabel x="32" y="40" text='Monthly spend' style="{ fill: '#002E22', fontSize: 17, fontWeight: 700, fontFamily: 'Expensify Neue', }"/><victorylabel x="32" y="62" text='As of: May 6, 12:49 PM PT' style="{ fill: '#73857E', fontSize: 11, fontWeight: 400, fontFamily: 'Expensify Neue', }"/><victorybar barwidth="11" cornerradius="{top: 6, bottom: 6}" style="{data: {fill: '#1E90F2'}}" data="[ {x: 1.13, y: 1080}, {x: 2.13, y: 1225}, {x: 3.13, y: 1375}, {x: 4.13, y: 1600}, {x: 5.13, y: 1630}, {x: 6.13, y: 1725}, {x: 7.13, y: 1400}, {x: 8.13, y: 1685}, {x: 9.13, y: 1725}, {x: 10.13, y: 1800}, {x: 11.13, y: 1800}, {x: 12.13, y: 1800}, ]" labels="[ 'Jan 2025: $1,080', 'Feb 2025: $1,225', 'Mar 2025: $1,375', 'Apr 2025: $1,600', 'May 2025: $1,630', 'Jun 2025: $1,725', 'Jul 2025: $1,400', 'Aug 2025: $1,685', 'Sep 2025: $1,725', 'Oct 2025: $1,800', 'Nov 2025: $1,800', 'Dec 2025: $1,800', ]"/><victorybar barwidth="11" cornerradius="{top: 6, bottom: 6}" style="{data: {fill: '#13C96B'}}" data="[ {x: 0.87, y: 1200}, {x: 1.87, y: 1320}, {x: 2.87, y: 1570}, ]" labels="['Jan 2026: $1,200', 'Feb 2026: $1,320', 'Mar 2026: $1,570']"/><victorybar barwidth="11" cornerradius="{top: 6, bottom: 6}" style="{data: {fill: '#FF6A00'}}" data="[{x: 3.87, y: 1820}]" labels="['Apr 2026: $1,820']"/><victoryaxis tickvalues="[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]" tickformat="['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']" style="{ axis: {stroke: '#E6E1DA', strokeWidth: 1}, ticks: {stroke: 'transparent'}, tickLabels: { fill: '#73857E', fontSize: 11, fontWeight: 500, fontFamily: 'Expensify Neue', padding: 16, }, }"/><victoryaxis dependentaxis tickvalues="[0, 500, 1000, 1500, 2000]" tickformat="['$0', '$500', '$1,000', '$1,500', '$2,000']" style="{ axis: {stroke: 'transparent'}, ticks: {stroke: 'transparent'}, grid: {stroke: '#E6E1DA', strokeWidth: 1}, tickLabels: { fill: '#73857E', fontSize: 11, fontWeight: 500, fontFamily: 'Expensify Neue', padding: 28, }, }"/><victorylegend x="150" y="378" orientation="horizontal" gutter="34" symbolspacer="10" style="{ labels: { fill: '#002E22', fontSize: 13, fontWeight: 500, fontFamily: 'Expensify Neue', }, }" data="[ {name: '2026 spend', symbol: {type: 'circle', fill: '#13C96B', size: 6}}, {name: '2025 spend', symbol: {type: 'circle', fill: '#1E90F2', size: 6}}, {name: 'Last month', symbol: {type: 'circle', fill: '#FF6A00', size: 6}}, ]"/></victorychart>`;
    test('complex real-world chart example round-trips intact', () => {
        expect(parser.htmlToMarkdown(html)).toBe(html);
        expect(parser.replace(html, {shouldEscapeText: false})).toBe(html);
    });
});
