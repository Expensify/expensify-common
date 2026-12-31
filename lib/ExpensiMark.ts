'worklet';

import Str from './str';
import * as Constants from './CONST';
import * as UrlPatterns from './Url';
import Logger from './Logger';
import TLD_REGEX from './tlds';
import * as Utils from './utils';

type Extras = {
    reportIDToName?: Record<string, string>;
    accountIDToName?: Record<string, string>;

    /**
     * @deprecated Replaced with mediaAttributeCachingFn
     */
    cacheVideoAttributes?: (vidSource: string, attrs: string) => void;

    /**
     * @deprecated Replaced with mediaAttributeCache
     */
    videoAttributeCache?: Record<string, string>;

    /**
     * Function used to cache HTML tag attributes during conversion to and from Markdown
     * @param mediaSource URI to media source
     * @param attrs Additional attributes to be cached
     */
    mediaAttributeCachingFn?: (mediaSource: string, attrs: string) => void;

    /**
     * Key/value cache for HTML tag attributes, where the key is media source URI, value is cached attributes
     */
    mediaAttributeCache?: Record<string, string>;
};
export type {Extras};

const EXTRAS_DEFAULT = {};
// These constants represent the ASCII ranges for digits (0-9) and letters (A-Z, a-z).
const ASCII_DIGIT_START = '0'.charCodeAt(0);
const ASCII_DIGIT_END = '9'.charCodeAt(0);
const ASCII_UPPERCASE_START = 'A'.charCodeAt(0);
const ASCII_UPPERCASE_END = 'Z'.charCodeAt(0);
const ASCII_LOWERCASE_START = 'a'.charCodeAt(0);
const ASCII_LOWERCASE_END = 'z'.charCodeAt(0);
const ASCII_WHITESPACE_END = ' '.charCodeAt(0);
const NON_BREAKING_SPACE_CODE = 160;
const URL_PROTOCOLS = ['https://', 'http://', 'ftps://', 'ftp://'] as const;
const URL_CANDIDATE_PREFIX_CHARACTERS = '@_*~';
const URL_TLD_LIST = TLD_REGEX.toLowerCase().split('|');
const URL_TLDS = new Set(URL_TLD_LIST);
// Caps TLD scanning at the longest known TLD so long invalid URL-like text avoids expensive regex work.
const MAX_URL_TLD_LENGTH = Math.max(...URL_TLD_LIST.map((tld) => tld.length));
const URL_HOSTNAME_LABEL_AT_POSITION_REGEX = new RegExp(UrlPatterns.URL_HOSTNAME_LABEL_REGEX, 'iy');
const URL_HOSTNAME_BOUNDARY_AT_POSITION_REGEX = new RegExp(UrlPatterns.URL_HOSTNAME_BOUNDARY_REGEX, 'iy');
const URL_SUFFIX_AT_POSITION_REGEX = new RegExp(
    `(?:\\:${UrlPatterns.URL_PORT_REGEX}(?![0-9]))?${UrlPatterns.URL_PATH_REGEX}(?:${UrlPatterns.URL_PARAM_REGEX}|${UrlPatterns.URL_FRAGMENT_REGEX})*`,
    'iy',
);
const PROTECTED_TAG_NAMES = new Set(['a', 'code', 'pre', 'video']);

type ReplacementFn = (extras: Extras, ...matches: string[]) => string;
type Replacement = ReplacementFn | string;
type ProcessFn = (textToProcess: string, replacement: Replacement, shouldKeepRawInput: boolean, shouldEscapeText: boolean, extras: Extras) => string;
type TextRange = {start: number; end: number};
type UrlCandidate = TextRange;
type HostnameAnalysis = {isValid: boolean; validHostnamePrefixEnd?: number};
type UrlRangeAnalysis = {hostnameEnd: number; invalidRanges?: undefined} | {hostnameEnd: number; invalidRanges: TextRange[]; urlEnd: number};
type MarkdownMarkerCharacter = '*' | '~';
type MarkdownMarker = {position: number; isProtected: boolean};
type CanOpenMarkdown = (text: string, position: number, isProtected: boolean) => boolean;

type CommonRule = {
    name: string;
    replacement: Replacement;
    rawInputReplacement?: Replacement;
    pre?: (input: string) => string;
    post?: (input: string) => string;
    shouldSkipProcessing?: (textToCheck: string) => boolean;
};

type RuleWithRegex = CommonRule & {
    regex: RegExp;
};

type RuleWithProcess = CommonRule & {
    process: ProcessFn;
};

type Rule = RuleWithRegex | RuleWithProcess;

type HtmlConversionRule = RuleWithRegex | {name: string; process: (html: string, extras: Extras) => string};
type HtmlAttribute = TextRange & {value: string};
type AttachmentTag = 'img' | 'video' | 'a';

type ReplaceOptions = {
    extras?: Extras;
    filterRules?: string[];
    disabledRules?: string[];
    shouldEscapeText?: boolean;
    shouldKeepRawInput?: boolean;
};

type TruncateOptions = {
    ellipsis?: string;
    truncateLastWord?: boolean;
    slop?: number;
    removeImageTag?: boolean;
};

const MARKDOWN_LINK_REGEX = new RegExp(`\\[((?:[^\\[\\]\\r\\n]*(?:\\[[^\\[\\]\\r\\n]*][^\\[\\]\\r\\n]*)*))]\\(${UrlPatterns.MARKDOWN_URL_REGEX}\\)(?![^<]*(<\\/pre>|<\\/code>))`, 'gi');
// The media scanner and the image and video patterns share this opener, so they always agree on where media starts.
const MARKDOWN_MEDIA_START_PATTERN = '!(?:\\[([^\\][]*(?:\\[[^\\][]*][^\\][]*)*)])?\\(';
const MARKDOWN_MEDIA_START_REGEX = new RegExp(MARKDOWN_MEDIA_START_PATTERN, 'g');
const MARKDOWN_IMAGE_REGEX = new RegExp(`${MARKDOWN_MEDIA_START_PATTERN}${UrlPatterns.MARKDOWN_URL_REGEX}\\)(?![^<]*(<\\/pre>|<\\/code>))`, 'gi');
const MARKDOWN_VIDEO_REGEX = new RegExp(
    `${MARKDOWN_MEDIA_START_PATTERN}((${UrlPatterns.MARKDOWN_URL_REGEX})\\.(?:${Constants.CONST.VIDEO_EXTENSIONS.join('|')}))\\)(?![^<]*(<\\/pre>|<\\/code>))`,
    'gi',
);
const BOLD_MARKDOWN_REGEX =
    /(?<!<[^>]*)(\b_|\B)\*(?!(?:<\/em))(?![^<]*(?:<\/pre>|<\/code>|<\/a>|<\/video>))((?![\s*])[\s\S]*?[^\s*](?<!\s))\*\B(?![^<]*>)(?![^<]*(<\/pre>|<\/code>|<\/a>|<\/video>))/g;
const STRIKETHROUGH_MARKDOWN_REGEX = /(?<!<[^>]*)\B~((?![\s~])[\s\S]*?[^\s~](?<!\s))~\B(?![^<]*>)(?![^<]*(<\/pre>|<\/code>|<\/a>|<\/video>))/g;

const SLACK_SPAN_NEW_LINE_TAG = '<span class="c-mrkdwn__br" data-stringify-type="paragraph-break" style="box-sizing: inherit; display: block; height: unset;"></span>';

const MEDIA_TAG_REGEX = /<(?:img|video)\b[^<>]*>/gi;

// Stand in for the brackets of media tags. NUL characters prevent conflicts with user content.
const MASKED_OPENING_BRACKET = `${String.fromCharCode(0)}o${String.fromCharCode(0)}`;
const MASKED_CLOSING_BRACKET = `${String.fromCharCode(0)}c${String.fromCharCode(0)}`;

// Preserve VirtualCFO chart blocks by matching the outer <VictoryChart> container.
// This captures all nested Victory components and prevents markup escaping during conversion.
const VICTORY_CHART_REGEX = /<VictoryChart\b[^>]*\/>|<VictoryChart\b[^>]*>[\s\S]*?<\/VictoryChart>/gi;

// Chart placeholders use NUL characters as delimiters to prevent conflicts with user content.
const VICTORY_CHART_PLACEHOLDER_DELIMITER = String.fromCharCode(0);
const VICTORY_CHART_PLACEHOLDER_PATTERN = new RegExp(`${VICTORY_CHART_PLACEHOLDER_DELIMITER}(\\d+)${VICTORY_CHART_PLACEHOLDER_DELIMITER}`, 'g');
const createVictoryChartPlaceholder = (index: number): string => `${VICTORY_CHART_PLACEHOLDER_DELIMITER}${index}${VICTORY_CHART_PLACEHOLDER_DELIMITER}`;

function extractVictoryChartTags(text: string): {
    text: string;
    tags: string[];
} {
    const tags: string[] = [];
    const out = text.replaceAll(VICTORY_CHART_REGEX, (match) => {
        const placeholder = createVictoryChartPlaceholder(tags.length);
        tags.push(match);
        return placeholder;
    });
    return {text: out, tags};
}

function restoreVictoryChartTags(text: string, tags: string[]): string {
    if (tags.length === 0) {
        return text;
    }
    return text.replaceAll(VICTORY_CHART_PLACEHOLDER_PATTERN, (match, idx) => tags[Number(idx)] ?? match);
}

/** Hides the brackets inside media tags, so the link rule cannot pair a bracket from a media URL with one from the text. */
function maskMediaTagBrackets(text: string): string {
    return text.replaceAll(MEDIA_TAG_REGEX, (tag) => tag.replaceAll('[', MASKED_OPENING_BRACKET).replaceAll(']', MASKED_CLOSING_BRACKET));
}

function unmaskMediaTagBrackets(text: string): string {
    return text.replaceAll(MASKED_OPENING_BRACKET, '[').replaceAll(MASKED_CLOSING_BRACKET, ']');
}

function resolveAttributeCache(extras?: Extras) {
    if (!extras) {
        return {attrCachingFn: undefined, attrCache: undefined};
    }

    return {
        attrCachingFn: extras.mediaAttributeCachingFn ?? extras.cacheVideoAttributes,
        attrCache: extras.mediaAttributeCache ?? extras.videoAttributeCache,
    };
}

function replaceTextWithExtras(text: string, regexp: RegExp, extras: Extras, replacement: Replacement): string {
    if (typeof replacement === 'function') {
        return text.replace(regexp, (...args) => replacement(extras, ...args));
    }
    return text.replace(regexp, replacement);
}

/** Finds the end of a tag without treating angle brackets inside attribute values as tag boundaries. */
function scanHtmlTagEnd(html: string, start: number): number {
    let quote = '';
    let index = start;
    for (; index < html.length; index++) {
        const character = html[index];
        if (quote) {
            if (character === quote) {
                quote = '';
            }
        } else if (character === '"' || character === "'") {
            quote = character;
        } else if (character === '>' || character === '<') {
            break;
        }
    }
    return index;
}

function findHtmlAttribute(attributes: string, name: string): HtmlAttribute | undefined {
    const attribute = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|[^\s"'<>]+))?/g;
    for (const match of attributes.matchAll(attribute)) {
        const value = match[2] ?? match[3];
        if (match[1].toLowerCase() === name && value !== undefined) {
            return {start: match.index, end: match.index + match[0].length, value};
        }
    }
    return undefined;
}

/**
 * Reads the HTML from left to right and replaces elements with the chosen tag name.
 * It skips elements inside `<code>` or `<pre>`.
 * For each match, it passes only the attributes and content of that element to the replacement function.
 */
function replaceHtmlElements(html: string, tag: AttachmentTag, replacement: (attributes: string, content: string, start: number) => string | undefined, allowNestedContent = false): string {
    const tagStart = /<(\/?)([a-z][\w:-]*)(?=[\s/>])|<!--/gi;
    const output: string[] = [];
    let outputStart = 0;
    let codeDepth = 0;
    let preDepth = 0;
    let openingTag: {range: TextRange; attributes: string} | undefined;

    const appendReplacement = (range: TextRange, attributes: string, content: string) => {
        const result = replacement(attributes, content, range.start);
        if (result === undefined) {
            return;
        }
        output.push(html.slice(outputStart, range.start), result);
        outputStart = range.end;
    };

    for (let match = tagStart.exec(html); match; match = tagStart.exec(html)) {
        const start = match.index;
        if (match[0] === '<!--') {
            // Skip the whole comment so tags inside it do not affect the scan.
            const end = html.indexOf('-->', tagStart.lastIndex);
            if (end === -1) {
                break;
            }
            tagStart.lastIndex = end + 3;
            continue;
        }

        const attributesStart = tagStart.lastIndex;
        const end = scanHtmlTagEnd(html, attributesStart);
        if (html[end] !== '>') {
            // Resume at the next possible tag or the end of the input.
            tagStart.lastIndex = end;
            continue;
        }
        tagStart.lastIndex = end + 1;

        const name = match[2].toLowerCase();
        const isClosing = match[1] === '/';
        const isSelfClosing = html[end - 1] === '/';

        // Track each kind of code tag separately so closing one does not close the other.
        const depthChange = isClosing ? -1 : Number(!isSelfClosing);
        if (name === 'code') {
            codeDepth = Math.max(0, codeDepth + depthChange);
        } else if (name === 'pre') {
            preDepth = Math.max(0, preDepth + depthChange);
        }
        if (name !== tag || codeDepth > 0 || preDepth > 0) {
            continue;
        }

        if (isClosing) {
            if (openingTag) {
                const {range, attributes} = openingTag;
                const content = html.slice(range.end, start);
                if (allowNestedContent || !/[<>]/.test(content)) {
                    appendReplacement({start: range.start, end: end + 1}, attributes, content);
                }
                openingTag = undefined;
            }
        } else {
            const range = {start, end: end + 1};
            const attributes = html.slice(attributesStart, end);
            if (tag === 'img') {
                appendReplacement(range, attributes, '');
            } else {
                openingTag = isSelfClosing ? undefined : {range, attributes};
            }
        }
    }

    return output.length ? output.concat(html.slice(outputStart)).join('') : html;
}

/**
 * Encodes the unmatched parentheses of a media URL, so they cannot be mistaken for the ones that delimit it in Markdown.
 * A parenthesis can also be an HTML entity here, because htmlToMarkdown decodes entities after it converts media.
 */
function encodeUnmatchedParentheses(url: string): string {
    const parts = url.split(/([()]|&[#\w]+;?)/);
    const unmatchedOpeningIndexes: number[] = [];
    for (let index = 0; index < parts.length; index++) {
        const character = Str.htmlDecode(parts[index]);
        if (character === '(') {
            unmatchedOpeningIndexes.push(index);
            parts[index] = character;
        } else if (character === ')') {
            parts[index] = unmatchedOpeningIndexes.pop() === undefined ? '%29' : character;
        }
    }
    for (const index of unmatchedOpeningIndexes) {
        parts[index] = '%28';
    }
    return parts.join('');
}

function replaceMediaWithMarkdown(html: string, tag: 'img' | 'video', extras: Extras): string {
    const {attrCachingFn} = resolveAttributeCache(extras);
    return replaceHtmlElements(html, tag, (attributes, content) => {
        const source = findHtmlAttribute(attributes, tag === 'img' ? 'src' : 'data-expensify-source');
        if (!source || (tag === 'video' && /\s/.test(source.value))) {
            return undefined;
        }

        const url = encodeUnmatchedParentheses(source.value);
        const extraAttributes = attributes.slice(source.end);
        if (tag === 'video') {
            if (extraAttributes && typeof attrCachingFn === 'function') {
                attrCachingFn(url, extraAttributes);
            }
            return content ? `![${content}](${url})` : `!(${url})`;
        }

        const alt = findHtmlAttribute(extraAttributes, 'alt');
        if (extraAttributes && typeof attrCachingFn === 'function') {
            const cachedAttributes = (alt ? extraAttributes.slice(0, alt.start) + extraAttributes.slice(alt.end) : extraAttributes).trim();
            attrCachingFn(url, cachedAttributes.endsWith('/') ? cachedAttributes.slice(0, -1).trimEnd() : cachedAttributes);
        }
        return alt?.value ? `![${alt.value}](${url})` : `!(${url})`;
    });
}

function replaceAttachmentsWithText(html: string, tag: AttachmentTag): string {
    return replaceHtmlElements(html, tag, (attributes) => {
        const source = findHtmlAttribute(attributes, tag === 'img' ? 'src' : 'data-expensify-source');
        return source && (tag === 'img' || !/\s/.test(source.value)) ? '[Attachment]' : undefined;
    });
}

/**
 * Returns whether `text` can use optimized candidate scanning instead of full-text parsing.
 *
 * @param text - Text to check.
 * @param shouldEscapeText - Whether HTML characters are escaped before parsing.
 * @returns Whether candidate scanning can be used safely.
 */
function canUseCandidateScanning(text: string, shouldEscapeText: boolean): boolean {
    return shouldEscapeText || (!text.includes('<') && !text.includes('>'));
}

/** Returns whether the character is an ASCII letter or digit. */
function isAsciiAlphaNumeric(character?: string): boolean {
    if (!character) {
        return false;
    }

    const code = character.charCodeAt(0);
    return (
        (code >= ASCII_DIGIT_START && code <= ASCII_DIGIT_END) ||
        (code >= ASCII_UPPERCASE_START && code <= ASCII_UPPERCASE_END) ||
        (code >= ASCII_LOWERCASE_START && code <= ASCII_LOWERCASE_END)
    );
}

/** Returns whether the character is an ASCII letter, digit, or underscore. */
function isWordCharacter(character?: string): boolean {
    return character === '_' || isAsciiAlphaNumeric(character);
}

/** Returns whether the marker at this position can open a bold range. */
function canOpenBoldMarkdown(text: string, position: number, isProtected: boolean): boolean {
    if (isProtected) {
        return false;
    }

    const nextCharacter = text[position + 1];
    if (!nextCharacter || /\s|\*/.test(nextCharacter) || text.startsWith('</em', position + 1)) {
        return false;
    }

    const previousCharacter = text[position - 1];
    if (!isWordCharacter(previousCharacter)) {
        return true;
    }
    return previousCharacter === '_' && !isWordCharacter(text[position - 2]);
}

/** Returns whether the marker at this position can open a strikethrough range. */
function canOpenStrikethroughMarkdown(text: string, position: number): boolean {
    if (isWordCharacter(text[position - 1])) {
        return false;
    }

    const nextCharacter = text[position + 1];
    return !!nextCharacter && !/\s|~/.test(nextCharacter);
}

/** Returns whether the marker at this position can close a bold or strikethrough range. */
function canCloseMarkdown(text: string, position: number, marker: MarkdownMarkerCharacter): boolean {
    const previousCharacter = text[position - 1];
    return !!previousCharacter && !/\s/.test(previousCharacter) && previousCharacter !== marker && !isWordCharacter(text[position + 1]);
}

/** Records when scanning enters or leaves <a>, <code>, <pre>, or <video>, then returns the character after the tag. */
function updateProtectedTagStack(text: string, tagStart: number, protectedTags: string[]): number | undefined {
    const tagEnd = text.indexOf('>', tagStart + 1);
    if (tagEnd === -1) {
        return undefined;
    }

    const tag = text.slice(tagStart + 1, tagEnd).trim();
    const isClosingTag = tag.startsWith('/');
    const tagName = tag.match(/^\/?\s*([a-z][a-z0-9-]*)/i)?.[1]?.toLowerCase();
    if (tagName && PROTECTED_TAG_NAMES.has(tagName)) {
        if (isClosingTag) {
            const matchingTagIndex = protectedTags.lastIndexOf(tagName);
            if (matchingTagIndex !== -1) {
                protectedTags.splice(matchingTagIndex, 1);
            }
        } else if (!tag.endsWith('/')) {
            protectedTags.push(tagName);
        }
    }

    return tagEnd + 1;
}

/** Returns whether the character can be part of a hostname such as example.com. */
function isHostnameCharacter(character?: string): boolean {
    return !!character && (isAsciiAlphaNumeric(character) || character === '-' || character === '.');
}

/** Returns whether the character is whitespace that ends a possible URL. */
function isUrlBoundarySpace(character: string): boolean {
    const code = character.charCodeAt(0);
    return code <= ASCII_WHITESPACE_END || code === NON_BREAKING_SPACE_CODE;
}

/** Returns the supported URL protocol that starts at this position, if one exists. */
function getProtocolAt(text: string, position: number) {
    const firstCharacter = text[position]?.toLowerCase();
    if (firstCharacter !== 'h' && firstCharacter !== 'f') {
        return undefined;
    }
    return URL_PROTOCOLS.find((protocol) => text.slice(position, position + protocol.length).toLowerCase() === protocol);
}

/**
 * Finds the valid prefix of a hostname label using the shared URL label pattern.
 *
 * @param text - Candidate URL text containing the label.
 * @param start - Index of the label's first character.
 * @returns The index after the valid label prefix, or undefined when the label starts with invalid syntax.
 */
function findValidHostnameLabelEnd(text: string, start: number): number | undefined {
    URL_HOSTNAME_LABEL_AT_POSITION_REGEX.lastIndex = start;
    const match = URL_HOSTNAME_LABEL_AT_POSITION_REGEX.exec(text);
    return match === null ? undefined : URL_HOSTNAME_LABEL_AT_POSITION_REGEX.lastIndex;
}

/**
 * Finds the first character after a URL's hostname.
 *
 * @param text - Text containing the URL candidate.
 * @param hostnameStart - Index of the hostname's first character.
 * @returns The index immediately after the hostname.
 */
function findHostnameEnd(text: string, hostnameStart: number): number {
    let hostnameEnd = hostnameStart;
    while (hostnameEnd < text.length && isHostnameCharacter(text[hostnameEnd])) {
        hostnameEnd++;
    }

    return hostnameEnd;
}

/**
 * Finds where a separate hostname can start after punctuation inside the current hostname run.
 *
 * @param text - Text containing the hostname run.
 * @param start - First index to check.
 * @param end - Index immediately after the hostname run.
 * @returns The next hostname start allowed by the URL pattern, or `end` when none exists.
 */
function findNextHostnameStart(text: string, start: number, end: number): number {
    for (let index = start; index < end; index++) {
        if (text[index - 1] !== '.' && text[index - 1] !== '-') {
            continue;
        }
        URL_HOSTNAME_BOUNDARY_AT_POSITION_REGEX.lastIndex = index;
        if (URL_HOSTNAME_BOUNDARY_AT_POSITION_REGEX.test(text)) {
            return index;
        }
    }
    return end;
}

/**
 * Finds the end of a known top-level domain after `dotPosition`.
 *
 * @param text - Candidate URL text.
 * @param dotPosition - Index of the dot immediately before the top-level domain.
 * @returns The index immediately after the top-level domain, or undefined when it is not known.
 */
function findKnownTldEnd(text: string, dotPosition: number): number | undefined {
    const maximumEnd = Math.min(text.length, dotPosition + 1 + MAX_URL_TLD_LENGTH);

    for (let end = dotPosition + 2; end <= maximumEnd; end++) {
        const currentCharacter = text[end - 1];
        if (!isAsciiAlphaNumeric(currentCharacter) && currentCharacter !== '-') {
            break;
        }

        const nextCharacter = text[end];
        const hasValidBoundary = !nextCharacter || nextCharacter === ':' || nextCharacter === '_' || !isWordCharacter(nextCharacter);
        if (hasValidBoundary && URL_TLDS.has(text.slice(dotPosition + 1, end).toLowerCase())) {
            return end;
        }
    }

    return undefined;
}

/**
 * Validates a hostname and records a linkable prefix before malformed punctuation in a later label.
 * Rejects the whole hostname when a label or its complete length exceeds a DNS limit.
 *
 * @param text - Text containing the URL candidate.
 * @param hostnameStart - Index of the hostname's first character.
 * @param hostnameEnd - Index immediately after the hostname.
 * @param hasProtocol - Whether the URL allows hostnames without a known TLD, including single-label hosts.
 * @returns The hostname validity and any prefix that can be linked before malformed punctuation.
 */
function analyzeHostname(text: string, hostnameStart: number, hostnameEnd: number, hasProtocol: boolean): HostnameAnalysis {
    let hostnameContentEnd = hostnameEnd;
    while (hostnameContentEnd > hostnameStart && (text[hostnameContentEnd - 1] === '.' || text[hostnameContentEnd - 1] === '-')) {
        hostnameContentEnd--;
    }

    if (hostnameContentEnd === hostnameStart) {
        return {isValid: false};
    }

    let labelStart = hostnameStart;
    let validHostnamePrefixEnd: number | undefined;
    for (let index = hostnameStart; index <= hostnameContentEnd; index++) {
        if (index !== hostnameContentEnd && text[index] !== '.') {
            continue;
        }

        const validLabelEnd = findValidHostnameLabelEnd(text, labelStart);
        if (validLabelEnd === undefined) {
            return {isValid: false, validHostnamePrefixEnd};
        }

        // Measure the valid label prefix before any trailing hyphens that end it.
        let labelContentEnd = index;
        while (labelContentEnd > labelStart && text[labelContentEnd - 1] === '-') {
            labelContentEnd--;
        }
        if (labelContentEnd - labelStart > Constants.MAX_URL_HOSTNAME_LABEL_LENGTH || labelContentEnd - hostnameStart > Constants.MAX_URL_HOSTNAME_LENGTH) {
            return {isValid: false};
        }
        // Protocol URLs can end at any valid label; bare URLs still need a known TLD.
        if (hasProtocol) {
            validHostnamePrefixEnd = validLabelEnd;
        }
        if (validLabelEnd !== index) {
            return {isValid: false, validHostnamePrefixEnd};
        }

        if (!hasProtocol && index !== hostnameContentEnd) {
            const tldEnd = findKnownTldEnd(text, index);
            if (tldEnd !== undefined && tldEnd <= hostnameContentEnd && tldEnd - hostnameStart <= Constants.MAX_URL_HOSTNAME_LENGTH) {
                validHostnamePrefixEnd = tldEnd;
            }
        }
        labelStart = index + 1;
    }

    return {isValid: true, validHostnamePrefixEnd};
}

/** Finds the candidate start, including any adjacent @, *, _, or ~ before the URL. */
function findUrlCandidateStart(text: string, start: number): number {
    let candidateStart = start;
    while (candidateStart > 0 && URL_CANDIDATE_PREFIX_CHARACTERS.includes(text[candidateStart - 1])) {
        candidateStart--;
    }
    return candidateStart;
}

/** Expands example.com to include nearby @, *, _, or ~ in any order, plus its path, until whitespace or HTML. */
function extendUrlCandidateBoundaries(text: string, start: number, end: number): UrlCandidate {
    let candidateEnd = end;
    while (candidateEnd < text.length && !isUrlBoundarySpace(text[candidateEnd]) && text[candidateEnd] !== '<') {
        candidateEnd++;
    }
    return {start: findUrlCandidateStart(text, start), end: candidateEnd};
}

/**
 * Checks whether lowercase `expected` occurs in `text` at `position`, ignoring letter case in `text`.
 *
 * @param text - Text to check.
 * @param expected - Lowercase string expected at `position`.
 * @param position - Index where the comparison begins.
 */
function startsWithIgnoreCase(text: string, expected: string, position: number): boolean {
    return text.slice(position, position + expected.length).toLowerCase() === expected;
}

/**
 * Finds the first unmatched closing parenthesis, which ends a URL rather than belonging to its path.
 *
 * @param text - Text containing the URL or its suffix.
 * @param start - First index to inspect, inclusive.
 * @param end - Last index to inspect, exclusive.
 * @returns The unmatched parenthesis index, or end when all closing parentheses are paired.
 */
function findUrlEndBeforeUnmatchedParenthesis(text: string, start: number, end: number): number {
    let unmatchedOpenParentheses = 0;
    for (let index = start; index < end; index++) {
        if (text[index] === '(') {
            unmatchedOpenParentheses++;
        } else if (text[index] === ')') {
            if (unmatchedOpenParentheses === 0) {
                return index;
            }
            unmatchedOpenParentheses--;
        }
    }
    return end;
}

/**
 * Bounds media URLs before validating them, so URL punctuation cannot swallow the next Markdown construct.
 * Index parentheses once rather than repeatedly matching the entire remaining chain of adjacent media.
 */
function replaceMarkdownMedia(text: string, regex: RegExp, extras: Extras, replacement: ReplacementFn): string {
    if (text.search(MARKDOWN_MEDIA_START_REGEX) === -1) {
        return text;
    }

    const closingParentheses = new Map<number, number>();
    const protectedEnds = new Set<number>();
    const pendingClosingParentheses: number[] = [];
    let isBeforeProtectedTag = false;
    for (let index = text.length - 1; index >= 0; index--) {
        if (text[index] === '<') {
            isBeforeProtectedTag = startsWithIgnoreCase(text, '</pre>', index) || startsWithIgnoreCase(text, '</code>', index);
        } else if (text[index] === ')') {
            pendingClosingParentheses.push(index);
            if (isBeforeProtectedTag) {
                protectedEnds.add(index + 1);
            }
        } else if (text[index] === '(') {
            const end = pendingClosingParentheses.pop();
            if (end !== undefined) {
                closingParentheses.set(index, end);
            }
        }
    }

    const startRegex = new RegExp(MARKDOWN_MEDIA_START_REGEX);
    const mediaRegex = new RegExp(regex.source, regex.flags.replace('g', 'y'));
    const output: string[] = [];
    let outputStart = 0;
    for (let start = startRegex.exec(text); start; start = startRegex.exec(text)) {
        const sourceStart = startRegex.lastIndex;
        const candidateEnd = closingParentheses.get(sourceStart - 1);
        // Fall back to the original text for an unpaired opener, preserving existing malformed-URL handling.
        const candidate = candidateEnd === undefined ? text : text.slice(start.index, candidateEnd + 1);
        mediaRegex.lastIndex = candidateEnd === undefined ? start.index : 0;
        const match = mediaRegex.exec(candidate);
        if (!match || protectedEnds.has(start.index + match[0].length)) {
            // The label of rejected media can still contain valid media.
            startRegex.lastIndex = start.index + 1;
            continue;
        }
        const end = start.index + match[0].length;
        output.push(text.slice(outputStart, start.index), replacement(extras, ...match));
        outputStart = end;
        startRegex.lastIndex = outputStart;
    }
    return output.length > 0 ? output.concat(text.slice(outputStart)).join('') : text;
}

/**
 * Finds where a URL ends by matching its optional port, path, query, and fragment after the hostname.
 *
 * @param text - Text containing the URL candidate.
 * @param hostnameEnd - Index immediately after the hostname.
 * @returns The first index after the URL recognized by ExpensiMark.
 */
function findUrlEnd(text: string, hostnameEnd: number): number {
    URL_SUFFIX_AT_POSITION_REGEX.lastIndex = hostnameEnd;
    const match = URL_SUFFIX_AT_POSITION_REGEX.exec(text);
    return findUrlEndBeforeUnmatchedParenthesis(text, hostnameEnd, hostnameEnd + (match?.[0].length ?? 0));
}

/**
 * Analyzes a URL candidate and protects invalid ranges while allowing separate domains after punctuation.
 *
 * @param text - Text containing the URL candidate.
 * @param urlStart - Index where the URL starts, excluding Markdown punctuation.
 * @param hostnameStart - Index where the hostname starts.
 * @returns The hostname end and any invalid ranges, plus the end of the connected URL text.
 */
function analyzeUrlRange(text: string, urlStart: number, hostnameStart: number): UrlRangeAnalysis {
    const hostnameEnd = findHostnameEnd(text, hostnameStart);
    const hostnameAnalysis = analyzeHostname(text, hostnameStart, hostnameEnd, hostnameStart !== urlStart);
    if (hostnameAnalysis.isValid) {
        return {hostnameEnd};
    }

    let invalidRangeEnd = findUrlEnd(text, hostnameEnd);
    if (text[hostnameEnd] === ':') {
        // The broad hostname scan can include the letters of the next protocol, as in example.com..http://valid.org.
        for (const protocol of URL_PROTOCOLS) {
            const protocolStart = hostnameEnd - protocol.indexOf(':');
            if (protocolStart >= hostnameStart && startsWithIgnoreCase(text, protocol, protocolStart)) {
                invalidRangeEnd = protocolStart;
                break;
            }
        }
    }

    const invalidRanges: TextRange[] = [];
    let invalidRangeStart = hostnameAnalysis.validHostnamePrefixEnd ?? urlStart;

    // Use the URL pattern's boundary rule to check each separate hostname after punctuation once.
    let index = findNextHostnameStart(text, hostnameStart + 1, hostnameEnd);
    while (index < hostnameEnd) {
        const followingHostnameStart = index;
        index = findNextHostnameStart(text, index + 1, hostnameEnd);
        const followingHostnameAnalysis = analyzeHostname(text, followingHostnameStart, index, false);
        if (followingHostnameAnalysis.validHostnamePrefixEnd === undefined) {
            continue;
        }

        invalidRanges.push({start: invalidRangeStart, end: followingHostnameStart});
        // Only a valid final hostname owns the path/query; malformed continuations keep their nested domains plain.
        invalidRangeStart = followingHostnameAnalysis.validHostnamePrefixEnd;
        if (followingHostnameAnalysis.isValid && index === hostnameEnd) {
            invalidRangeStart = invalidRangeEnd;
        }
    }
    if (invalidRangeStart < invalidRangeEnd) {
        invalidRanges.push({start: invalidRangeStart, end: invalidRangeEnd});
    }

    return {hostnameEnd, invalidRanges, urlEnd: invalidRangeEnd};
}

/**
 * Finds the first hostname character before a known top-level domain, including invalid labels.
 *
 * @param text - Text containing the bare hostname.
 * @param dotPosition - Index of the dot immediately before the known top-level domain.
 * @returns The start of the hostname run, including leading dots and hyphens.
 */
function findRawHostnameStart(text: string, dotPosition: number): number {
    let hostnameStart = dotPosition;
    while (hostnameStart > 0 && isHostnameCharacter(text[hostnameStart - 1])) {
        hostnameStart--;
    }

    return hostnameStart;
}

/**
 * Finds URL ranges whose hostname is malformed or exceeds the supported DNS length limits.
 * These ranges keep both URL parsing paths from matching domains inside invalid hostname labels or connected URL suffixes.
 *
 * @param text - Text containing possible protocol and bare URLs.
 * @returns Connected invalid URL ranges that must remain plain text.
 */
function findInvalidUrlRanges(text: string): TextRange[] {
    const ranges: TextRange[] = [];
    let index = 0;

    while (index < text.length) {
        const matchedProtocol = getProtocolAt(text, index);
        let analysis: UrlRangeAnalysis;

        if (matchedProtocol) {
            analysis = analyzeUrlRange(text, index, index + matchedProtocol.length);
        } else {
            if (text[index] !== '.') {
                index++;
                continue;
            }

            const tldEnd = findKnownTldEnd(text, index);
            if (tldEnd === undefined) {
                index++;
                continue;
            }

            const hostnameStart = findRawHostnameStart(text, index);
            analysis = analyzeUrlRange(text, hostnameStart, hostnameStart);
        }

        if (analysis.invalidRanges) {
            for (const range of analysis.invalidRanges) {
                ranges.push(range);
            }
            index = analysis.urlEnd;
        } else {
            // Skip the valid URL's suffix so domains in its path, query, or fragment are not scanned again.
            index = findUrlEnd(text, analysis.hostnameEnd);
        }
    }

    return ranges;
}

/**
 * Creates the text searched by the URL regex. It replaces rejected URL ranges with spaces
 * so the regex can find other URLs. The result keeps the original length because the parser
 * uses the match indexes to build output from the original text.
 *
 * @param text - Original text being parsed for URLs.
 * @param invalidRanges - Ordered, non-overlapping ranges rejected by URL validation.
 * @returns A copy of `text` with those ranges replaced by spaces.
 */
function maskInvalidUrlRanges(text: string, invalidRanges: TextRange[]): string {
    const parts: string[] = [];
    let start = 0;
    for (const range of invalidRanges) {
        // Output still comes from the original text; spaces only stop regexes from crossing invalid ranges.
        parts.push(text.slice(start, range.start), ' '.repeat(range.end - range.start));
        start = range.end;
    }
    parts.push(text.slice(start));
    return parts.join('');
}

/**
 * Removes candidates that the original full-text URL regex would reject because of later HTML.
 * It scans right to left so each candidate can use the nearest later HTML boundary without copying a long suffix.
 *
 * @param text - Text containing candidate URLs and later HTML boundaries.
 * @param candidates - URL candidates ordered by their position in `text`.
 * @returns Candidates that keep candidate-scanning output compatible with full-text parsing.
 */
function filterUrlCandidatesBlockedByFollowingHtml(text: string, candidates: UrlCandidate[]): UrlCandidate[] {
    if (candidates.length === 0 || (!text.includes('<') && !text.includes('>'))) {
        return candidates;
    }

    const validCandidates: UrlCandidate[] = [];
    let candidateIndex = candidates.length - 1;
    let nextLessThan = text.length;
    let nextGreaterThan = text.length;
    let nextOpeningAnchor = text.length;
    let nextClosingAnchor = text.length;

    for (let index = text.length; index >= 0 && candidateIndex >= 0; index--) {
        if (text[index] === '<') {
            nextLessThan = index;
            if (text[index + 1]?.toLowerCase() === 'a') {
                nextOpeningAnchor = index;
            } else if (startsWithIgnoreCase(text, '</a>', index)) {
                nextClosingAnchor = index;
            }
        } else if (text[index] === '>') {
            nextGreaterThan = index;
        }

        while (candidateIndex >= 0 && candidates[candidateIndex].end === index) {
            // Match the original URL regex when later HTML changes whether this candidate is valid.
            const firstHtmlBoundaryIsClosingTag = nextLessThan < nextGreaterThan && text.startsWith('</', nextLessThan) && !startsWithIgnoreCase(text, '</h1>', nextLessThan);
            const firstTagIsProtectedClosingTag = startsWithIgnoreCase(text, '</pre>', nextLessThan) || startsWithIgnoreCase(text, '</code>', nextLessThan);
            const isBlockedByFollowingHtml =
                // Mirrors `(?![^<]*>)`: reject when `>` appears before the next `<`.
                nextGreaterThan < nextLessThan ||
                // Mirrors `[^<>]*<\/(?!h1>)`: reject a later closing tag other than `</h1>`.
                firstHtmlBoundaryIsClosingTag ||
                // Mirrors `((?:(?!<a).)+)?<\/a>`: reject `</a>` unless another `<a>` appears first.
                nextClosingAnchor < nextOpeningAnchor ||
                // Mirrors `[^<]*(<\/pre>|<\/code>)`: reject a later protected closing tag.
                firstTagIsProtectedClosingTag;

            if (!isBlockedByFollowingHtml) {
                validCandidates.push(candidates[candidateIndex]);
            }
            candidateIndex--;
        }
    }

    return validCandidates.reverse();
}

/** Finds possible URL ranges, skips URL-looking text inside protected tags, rejects malformed or oversized hostnames, and leaves remaining validation to the existing regex. */
function findUrlCandidates(text: string): UrlCandidate[] {
    const candidates: UrlCandidate[] = [];
    const protectedTags: string[] = [];
    let index = 0;

    while (index < text.length) {
        if (text[index] === '<') {
            const nextIndex = updateProtectedTagStack(text, index, protectedTags);
            if (nextIndex === undefined) {
                // An incomplete tag is plain text, so skip only `<` and keep scanning for later URLs.
                index++;
                continue;
            }
            index = nextIndex;
            continue;
        }
        if (protectedTags.length > 0) {
            index++;
            continue;
        }

        const matchedProtocol = getProtocolAt(text, index);
        let urlStart = index;
        let candidateEnd: number;
        if (matchedProtocol) {
            candidateEnd = index + matchedProtocol.length;
        } else {
            if (text[index] !== '.') {
                index++;
                continue;
            }

            const tldEnd = findKnownTldEnd(text, index);
            if (tldEnd === undefined) {
                index++;
                continue;
            }
            urlStart = findRawHostnameStart(text, index);
            candidateEnd = tldEnd;
        }

        const analysis = analyzeUrlRange(text, urlStart, matchedProtocol ? candidateEnd : urlStart);
        if (analysis.invalidRanges) {
            // Match valid portions separately so long rejected gaps never reach the full URL regex.
            let candidateStart = urlStart;
            for (const range of analysis.invalidRanges) {
                if (candidateStart < range.start) {
                    candidates.push({start: findUrlCandidateStart(text, candidateStart), end: range.start});
                }
                candidateStart = range.end;
            }
            if (candidateStart < analysis.urlEnd) {
                candidates.push({start: findUrlCandidateStart(text, candidateStart), end: analysis.urlEnd});
            }
            index = analysis.urlEnd;
            continue;
        }

        const broadCandidate = extendUrlCandidateBoundaries(text, urlStart, candidateEnd);
        candidates.push(broadCandidate);
        index = broadCandidate.end;
    }

    return filterUrlCandidatesBlockedByFollowingHtml(text, candidates);
}

/** Finds possible bold or strikethrough pairs, preserves marker order inside protected tags, and runs the existing regex only on each candidate. */
function replaceMarkdownCandidates(text: string, regexp: RegExp, replacement: Replacement, marker: MarkdownMarkerCharacter, canOpen: CanOpenMarkdown): string {
    if (!text.includes(marker)) {
        return text;
    }

    const markers: MarkdownMarker[] = [];
    const protectedTags: string[] = [];
    let index = 0;

    while (index < text.length) {
        if (text[index] === '<') {
            const nextIndex = updateProtectedTagStack(text, index, protectedTags);
            if (nextIndex === undefined) {
                break;
            }
            index = nextIndex;
            continue;
        }

        // Keep protected markers in order, but remember that they cannot be replaced.
        if (text[index] === marker) {
            markers.push({position: index, isProtected: protectedTags.length > 0});
        }
        index++;
    }

    // A Markdown range needs both an opening and closing marker, such as the two * characters in *bold*.
    if (markers.length < 2) {
        return text;
    }

    const output = [];
    const candidateRegex = regexp;
    let outputStart = 0;
    let openingMarker: MarkdownMarker | undefined;

    for (const currentMarker of markers) {
        const markerPosition = currentMarker.position;
        if (openingMarker === undefined) {
            openingMarker = canOpen(text, markerPosition, currentMarker.isProtected) ? currentMarker : undefined;
            continue;
        }
        if (currentMarker.isProtected || !canCloseMarkdown(text, markerPosition, marker)) {
            continue;
        }

        if (openingMarker.isProtected) {
            openingMarker = undefined;
            continue;
        }

        const openingPosition = openingMarker.position;
        const prefixLength = openingPosition > 0 ? 1 : 0;
        const suffixLength = markerPosition + 1 < text.length ? 1 : 0;
        const candidateStart = openingPosition - prefixLength;
        const candidateEnd = markerPosition + 1 + suffixLength;
        const candidate = text.slice(candidateStart, candidateEnd);
        candidateRegex.lastIndex = 0;
        const candidateMatch = candidateRegex.exec(candidate);
        if (!candidateMatch) {
            openingMarker = canOpen(text, markerPosition, currentMarker.isProtected) ? currentMarker : undefined;
            continue;
        }
        candidateRegex.lastIndex = 0;
        const replacedCandidate = replaceTextWithExtras(candidate, candidateRegex, EXTRAS_DEFAULT, replacement);
        if (replacedCandidate !== candidate) {
            const replacedCoreEnd = suffixLength ? replacedCandidate.length - suffixLength : replacedCandidate.length;
            output.push(text.slice(outputStart, openingPosition));
            output.push(replacedCandidate.slice(prefixLength, replacedCoreEnd));
            outputStart = markerPosition + 1;
            openingMarker = undefined;
            continue;
        }
        openingMarker = undefined;
    }

    if (output.length === 0) {
        return text;
    }

    output.push(text.slice(outputStart));
    return output.join('');
}

/**
 * Creates the common processor for bold and strikethrough Markdown rules.
 *
 * @param regex - Rule regex used to validate a Markdown candidate.
 * @param marker - Markdown marker used to find candidate ranges.
 * @param canOpen - Checks whether a marker can start a Markdown range.
 * @returns A processor that uses candidate scanning when safe and the original regex otherwise.
 */
function processMarkdownRule(regex: RegExp, marker: MarkdownMarkerCharacter, canOpen: CanOpenMarkdown): ProcessFn {
    return (textToProcess, replacement, _shouldKeepRawInput, shouldEscapeText) => {
        if (canUseCandidateScanning(textToProcess, shouldEscapeText)) {
            return replaceMarkdownCandidates(textToProcess, regex, replacement, marker, canOpen);
        }
        return replaceTextWithExtras(textToProcess, regex, EXTRAS_DEFAULT, replacement);
    };
}

/**
 * replace block element with '\n' if :
 * 1. We have text within the element.
 * 2. The text does not end with a new line.
 * 3. It's not the last element in the string.
 */
function replaceBlockElementWithNewLine(htmlString: string): string {
    let splitText = htmlString
        // Lines starting with quote mark '>' will have '\n' added to them so to avoid adding extra '\n', remove the block element right next to it
        .replaceAll(
            /<blockquote>> (<div.*?>|<\/div>|<comment.*?>|\n<\/comment>|<\/comment>|<h1>|<\/h1>|<h2>|<\/h2>|<h3>|<\/h3>|<h4>|<\/h4>|<h5>|<\/h5>|<h6>|<\/h6>|<p>|<\/p>|<li>|<\/li>)/gi,
            '<blockquote>> ',
        )
        .split(
            /<div.*?>|<\/div>|<comment.*?>|\n<\/comment>|<\/comment>|<h1>|<\/h1>|<h2>|<\/h2>|<h3>|<\/h3>|<h4>|<\/h4>|<h5>|<\/h5>|<h6>|<\/h6>|<p>|<\/p>|<li>|<\/li>|<blockquote>|<\/blockquote>/,
        );
    const stripHTML = (text: string) => Str.stripHTML(text);
    splitText = splitText.map(stripHTML);
    let joinedText = '';

    // Delete whitespace at the end
    while (splitText.length) {
        if (splitText[splitText.length - 1].trim().length > 0 || splitText[splitText.length - 1].match(/\n/)) {
            break;
        }
        splitText.pop();
    }

    const processText = (text: string, index: number) => {
        if (text.trim().length === 0 && !text.match(/\n/)) {
            return;
        }

        // Insert '\n' unless it ends with '\n' or it's the last element, or if it's a header ('# ') with a space.
        if (text.match(/\n[\s]?$/) || index === splitText.length - 1 || text === '# ') {
            joinedText += text;
        } else {
            joinedText += `${text}\n`;
        }
    };

    for (const [index, text] of splitText.entries()) {
        processText(text, index);
    }

    return joinedText;
}

/** Check if the input text includes only the open or the close tag of an element. */
function containsNonPairTag(textToCheck: string): boolean {
    // Create a regular expression to match HTML tags
    const tagRegExp = /<([a-z][a-z0-9-]*)\b[^>]*>|<\/([a-z][a-z0-9-]*)\s*>/gi;

    // Use a stack to keep track of opening tags
    const tagStack = [];

    // Match all HTML tags in the string
    let match = tagRegExp.exec(textToCheck);
    while (match) {
        const openingTag = match[1];
        const closingTag = match[2];

        if (openingTag && openingTag !== 'br') {
            // If it's an opening tag, push it onto the stack
            tagStack.push(openingTag);
        } else if (closingTag) {
            // If it's a closing tag, pop the top of the stack
            const expectedTag = tagStack.pop();

            // If the closing tag doesn't match the expected opening tag, return false
            if (closingTag !== expectedTag) {
                return true;
            }
        }
        match = tagRegExp.exec(textToCheck);
    }

    // If there are any tags left in the stack, they're unclosed
    return tagStack.length !== 0;
}

/**
 * Determines the end position to truncate the HTML content while considering word boundaries.
 */
function getEndPosition(content: string, tailPosition: number | undefined, maxLength: number, totalLength: number, opts: TruncateOptions) {
    const WORD_BREAK_REGEX = /\W+/g;
    const defaultPosition = maxLength - totalLength;
    const slop = opts.slop;
    if (!slop) {
        return defaultPosition;
    }

    let position = defaultPosition;
    const isShort = defaultPosition < slop;
    const slopPos = isShort ? defaultPosition : slop - 1;
    const substr = content.slice(isShort ? 0 : defaultPosition - slop, tailPosition !== undefined ? tailPosition : defaultPosition + slop);
    const wordBreakMatch = WORD_BREAK_REGEX.exec(substr);

    if (!opts.truncateLastWord) {
        if (tailPosition && substr.length <= tailPosition) {
            position = substr.length;
        } else {
            while (wordBreakMatch !== null) {
                if (wordBreakMatch.index < slopPos) {
                    position = defaultPosition - (slopPos - wordBreakMatch.index);
                    if (wordBreakMatch.index === 0 && defaultPosition <= 1) {
                        break;
                    }
                } else if (wordBreakMatch.index === slopPos) {
                    position = defaultPosition;
                    break;
                } else {
                    position = defaultPosition + (wordBreakMatch.index - slopPos);
                    break;
                }
            }
        }
        if (content.charAt(position - 1).match(/\s$/)) {
            position--;
        }
    }

    return position;
}

/**
 * Truncate HTML string and keep tag safe.
 * pulled from https://github.com/huang47/nodejs-html-truncate/blob/master/lib/truncate.js
 */
function truncateHTML(html: string, maxLength: number, options?: TruncateOptions) {
    const EMPTY_STRING = '';
    const DEFAULT_TRUNCATE_SYMBOL = '...';
    const DEFAULT_SLOP = Math.min(10, maxLength);
    const tagsStack = [];
    const KEY_VALUE_REGEX = '((?:\\s+(?:\\w+|-)+(?:\\s*=\\s*(?:"(?:\\\\.|[^"\\\\])*"|\'(?:\\\\.|[^\'\\\\])*\'|[^\'">\\s]+))?)*)';
    const IS_CLOSE_REGEX = '\\s*\\/?\\s*';
    const CLOSE_REGEX = '\\s*\\/\\s*';
    const SELF_CLOSE_REGEX = new RegExp(`<\\/?(\\w+)${KEY_VALUE_REGEX}${CLOSE_REGEX}>`);
    const HTML_TAG_REGEX = new RegExp(`<\\/?(\\w+)${KEY_VALUE_REGEX}${IS_CLOSE_REGEX}>`);
    const URL_REGEX = /(((ftp|https?):\/\/)[\\-\w@:%_\\+.~#?,&\\/\\/=]+)|((mailto:)?[_.\w\\-]+@([\w][\w\\-]+\.)+[a-zA-Z]{2,3})/g;
    const IMAGE_TAG_REGEX = new RegExp(`<img\\s*${KEY_VALUE_REGEX}${CLOSE_REGEX}>`);
    let truncatedContent = EMPTY_STRING;
    let totalLength = 0;
    let matches = HTML_TAG_REGEX.exec(html);
    let endResult;
    let index;
    let tag;
    let selfClose = null;
    let htmlString = html;

    const opts = {
        ellipsis: DEFAULT_TRUNCATE_SYMBOL,
        truncateLastWord: true,
        slop: DEFAULT_SLOP,
        ...options,
    };

    function removeImageTag(content: string): string {
        const match = IMAGE_TAG_REGEX.exec(content);
        if (!match) {
            return content;
        }

        const matchIndex = match.index;
        const matchLength = match[0].length;

        return content.substring(0, matchIndex) + content.substring(matchIndex + matchLength);
    }

    function closeTags(tags: string[]): string {
        return tags
            .reverse()
            .map((mappedTag) => `</${mappedTag}>`)
            .join('');
    }

    while (matches) {
        matches = HTML_TAG_REGEX.exec(htmlString);

        if (!matches) {
            if (totalLength >= maxLength) {
                break;
            }

            matches = URL_REGEX.exec(htmlString);
            if (!matches || matches.index >= maxLength) {
                truncatedContent += htmlString.substring(0, getEndPosition(htmlString, undefined, maxLength, totalLength, opts));
                break;
            }

            while (matches) {
                endResult = matches[0];
                if (endResult !== null) {
                    index = matches.index;
                    const truncateEnd = index + endResult.length;
                    truncatedContent += htmlString.substring(0, truncateEnd - totalLength);
                    htmlString = htmlString.substring(index + endResult.length);
                    matches = URL_REGEX.exec(htmlString);
                }
            }
            break;
        }

        endResult = matches[0];
        index = matches.index;

        if (totalLength + index > maxLength) {
            truncatedContent += htmlString.substring(0, getEndPosition(htmlString, index, maxLength, totalLength, opts));
            break;
        } else {
            totalLength += index;
            truncatedContent += htmlString.substring(0, index);
        }

        if (endResult[1] === '/') {
            tagsStack.pop();
            selfClose = null;
        } else {
            selfClose = SELF_CLOSE_REGEX.exec(endResult);
            if (!selfClose) {
                tag = matches[1];
                tagsStack.push(tag);
            }
        }

        truncatedContent += selfClose ? selfClose[0] : endResult;
        htmlString = htmlString.substring(index + endResult.length);
    }

    if (htmlString.length > maxLength - totalLength && opts.ellipsis) {
        truncatedContent += opts.ellipsis ? '...' : '';
    }
    truncatedContent += closeTags(tagsStack);

    if (opts.removeImageTag) {
        truncatedContent = removeImageTag(truncatedContent);
    }

    return truncatedContent;
}

export default class ExpensiMark {
    static Log = new Logger({
        serverLoggingCallback: () => undefined,
        // eslint-disable-next-line no-console
        clientLoggingCallback: (message) => console.warn(message),
        isDebug: true,
    });

    /**
     * Set the logger to use for logging inside of the ExpensiMark class
     * @param logger - The logger object to use
     */
    static setLogger(logger: Logger) {
        ExpensiMark.Log = logger;
    }

    /** Rules to apply to the text */
    rules: Rule[];

    /**
     * The rules for converting an HTML comment to markdown.
     * Order of rules is important
     */
    htmlToMarkdownRules: HtmlConversionRule[];

    /**
     * The list of rules to covert the HTML to text.
     * Order of rules is important
     */
    htmlToTextRules: HtmlConversionRule[];

    /**
     * The list of rules that we have to exclude in shouldKeepWhitespaceRules list.
     */
    whitespaceRulesToDisable = ['newline', 'replacepre', 'replacebr', 'replaceh1br'];

    /**
     * The list of rules that have to be applied when shouldKeepWhitespace flag is true.
     */
    filterRules: (rule: Rule) => boolean;

    /**
     * Filters rules to determine which should keep whitespace.
     */
    shouldKeepWhitespaceRules: Rule[];

    /**
     * maxQuoteDepth is the maximum depth of nested quotes that we want to support.
     */
    maxQuoteDepth: number;

    /**
     * currentQuoteDepth is the current depth of nested quotes that we are processing.
     */
    currentQuoteDepth: number;

    constructor() {
        /**
         * The list of regex replacements to do on a comment. Check the link regex is first so links are processed
         * before other delimiters
         */
        this.rules = [
            // Apply the emoji first avoid applying any other formatting rules inside of it
            {
                name: 'emoji',
                regex: Constants.CONST.REG_EXP.EMOJI_RULE,
                replacement: (_extras, match) => `<emoji>${match}</emoji>`,
            },

            /**
             * Apply the code-fence to avoid replacing anything inside of it that we're not supposed to
             * (aka any rule with the '(?![^<]*<\/pre>)' avoidance in it
             */
            {
                name: 'codeFence',

                // &#x60; is a backtick symbol we are matching on three of them before then after a new line character
                regex: /(?<![^^\r\n])((?:&#x60;&#x60;&#x60;|```)(\r\n|\n))((?:\s*?(?!(?:\r\n|\n)?(?:&#x60;&#x60;&#x60;|```)(?!&#x60;|`))[\S])+\s*?(?:\r\n|\n))(&#x60;&#x60;&#x60;|```)/g,

                // We're using a function here to perform an additional replace on the content
                // inside the backticks because Android is not able to use <pre> tags and does
                // not respect whitespace characters at all like HTML does. We do not want to mess
                // with the new lines here since they need to be converted into <br>. And we don't
                // want to do this anywhere else since that would break HTML.
                // &nbsp; will create styling issues so use &#32;
                replacement: (_extras, _match, _g1, _g2, textWithinFences) => {
                    const group = textWithinFences.replaceAll(/(?:(?![\n\r])\s)/g, '&#32;');
                    return `<pre>${group}</pre>`;
                },
                rawInputReplacement: (_extras, _match, _g1, newLineCharacter, textWithinFences) => {
                    const group = textWithinFences.replaceAll(/(?:(?![\n\r])\s)/g, '&#32;').replaceAll(/<emoji>|<\/emoji>/g, '');
                    return `<pre>${newLineCharacter}${group}</pre>`;
                },
            },

            /**
             * Converts markdown style video to video tags e.g. ![Expensify](https://www.expensify.com/attachment.mp4)
             * We need to convert before image rules since they will not try to create a image tag from an existing video URL
             * Extras arg could contain the attribute cache for the video tag which is cached during the html-to-markdown conversion
             */
            {
                name: 'video',
                process: (textToProcess, replacement, _shouldKeepRawInput, _shouldEscapeText, extras) =>
                    replaceMarkdownMedia(textToProcess, MARKDOWN_VIDEO_REGEX, extras, replacement as ReplacementFn),
                /**
                 * @param extras - The extras object
                 * @param videoName - The first capture group - video name
                 * @param videoSource - The second capture group - video URL
                 * @return Returns the HTML video tag
                 */
                replacement: (extras, _match, videoName, videoSource) => {
                    const attrCache = resolveAttributeCache(extras).attrCache;
                    const extraAttrs = attrCache && attrCache[videoSource];
                    return `<video data-expensify-source="${Str.sanitizeURL(videoSource)}" ${extraAttrs || ''}>${videoName ? `${videoName}` : ''}</video>`;
                },
                rawInputReplacement: (extras, _match, videoName, videoSource) => {
                    const attrCache = resolveAttributeCache(extras).attrCache;
                    const extraAttrs = attrCache && attrCache[videoSource];
                    return `<video data-expensify-source="${Str.sanitizeURL(videoSource)}" data-raw-href="${videoSource}" data-link-variant="${typeof videoName === 'string' ? 'labeled' : 'auto'}" ${extraAttrs || ''}>${videoName ? `${videoName}` : ''}</video>`;
                },
                shouldSkipProcessing: (textToCheck) => {
                    const missingSpecialCharacters = !textToCheck.includes('!') || !textToCheck.includes('(') || !textToCheck.includes(')');
                    const missingVideoExtension = !Constants.CONST.VIDEO_EXTENSIONS.some((extension) => textToCheck.toLowerCase().includes(`.${extension.toLowerCase()}`));
                    return missingSpecialCharacters || missingVideoExtension;
                },
            },

            /**
             * Apply inline code-block to avoid applying any other formatting rules inside of it,
             * like we do for the multi-line code-blocks
             */
            {
                name: 'inlineCodeBlock',

                // Use the url escaped version of a backtick (`) symbol. Mobile platforms do not support lookbehinds,
                // so capture the first and third group and place them in the replacement.
                // but we should not replace backtick symbols if they include <pre> tags between them.
                // At least one non-whitespace character or a specific whitespace character (" " and "\u00A0")
                // must be present inside the backticks.
                regex: /(\B|_|)(?:&#x60;|`)(.*?)(?:&#x60;|`)(\B|_|)(?!(?!<pre>)[^<]*(?:<(?!pre>)[^<]*)*<\/pre>|[^<]*<\/video>)/gm,
                replacement: (_extras, match, g1, g2, g3) => {
                    const g2Value = g2.trim() === '' ? g2.replaceAll(' ', '&nbsp;') : g2;
                    if (!g2Value) {
                        return match;
                    }
                    return `${g1}<code>${g2Value}</code>${g3}`;
                },
                rawInputReplacement: (_extras, match, g1, g2, g3) => (g2 ? `${g1}<code>${g2}</code>${g3}` : match),
            },

            /**
             * Converts markdown style links to anchor tags e.g. [Expensify](concierge@expensify.com)
             * We need to convert before the auto email link rule and the manual link rule since it will not try to
             * create a link from an existing anchor tag.
             */
            {
                name: 'email',
                process: (textToProcess, replacement, shouldKeepRawInput) => {
                    const regex = new RegExp(`(?!\\[\\s*\\])\\[([^[\\]]*)]\\((mailto:)?${Constants.CONST.REG_EXP.MARKDOWN_EMAIL}\\)`, 'gim');
                    return this.modifyTextForEmailLinks(regex, textToProcess, replacement as ReplacementFn, shouldKeepRawInput);
                },
                replacement: (_extras, match, g1, g2) => {
                    if (!g1.trim()) {
                        return match;
                    }
                    const label = g1.trim();
                    const href = `mailto:${g2}`;
                    const formattedLabel = label === href ? g2 : label;
                    return `<a href="${href}">${formattedLabel}</a>`;
                },
                rawInputReplacement: (_extras, match, g1, g2, g3) => {
                    if (!g1.trim()) {
                        return match;
                    }

                    const dataRawHref = g2 ? g2 + g3 : g3;
                    const href = `mailto:${g3}`;
                    return `<a href="${href}" data-raw-href="${dataRawHref}" data-link-variant="labeled">${g1}</a>`;
                },
            },

            {
                name: 'heading1',
                process: (textToProcess, replacement, shouldKeepRawInput = false) => {
                    const regexp = shouldKeepRawInput ? /^# ( *(?! )(?:(?!<pre>|<video>|\n|\r\n).)+)/gm : /^# +(?! )((?:(?!<pre>|<video>|\n|\r\n).)+)/gm;
                    return replaceTextWithExtras(textToProcess, regexp, EXTRAS_DEFAULT, replacement);
                },
                replacement: '<h1>$1</h1>',
            },

            /**
             * Converts markdown style images to image tags e.g. ![Expensify](https://www.expensify.com/attachment.png)
             * We need to convert before linking rules since they will not try to create a link from an existing img
             * tag.
             * Additional sanitization is done to the alt attribute to prevent parsing it further to html by later
             * rules.
             * Additional tags from cache are applied to the result HTML.
             */
            {
                name: 'image',
                process: (textToProcess, replacement, _shouldKeepRawInput, _shouldEscapeText, extras) =>
                    replaceMarkdownMedia(textToProcess, MARKDOWN_IMAGE_REGEX, extras, replacement as ReplacementFn),
                replacement: (extras, _match, imgAlt, imgSource) => {
                    const attrCache = resolveAttributeCache(extras).attrCache;
                    const extraAttrs = attrCache && attrCache[imgSource];
                    return `<img src="${Str.sanitizeURL(imgSource)}"${imgAlt ? ` alt="${this.escapeAttributeContent(imgAlt)}"` : ''} ${extraAttrs || ''}/>`;
                },
                rawInputReplacement: (extras, _match, imgAlt, imgSource) => {
                    const attrCache = resolveAttributeCache(extras).attrCache;
                    const extraAttrs = attrCache && attrCache[imgSource];
                    return `<img src="${Str.sanitizeURL(imgSource)}"${imgAlt ? ` alt="${this.escapeAttributeContent(imgAlt)}"` : ''} data-raw-href="${imgSource}" data-link-variant="${typeof imgAlt === 'string' ? 'labeled' : 'auto'}" ${extraAttrs || ''}/>`;
                },
                shouldSkipProcessing: (textToCheck) => !textToCheck.includes('!') || !textToCheck.includes('(') || !textToCheck.includes(')'),
            },

            /**
             * Converts markdown style links to anchor tags e.g. [Expensify](https://www.expensify.com)
             * We need to convert before the autolink rule since it will not try to create a link
             * from an existing anchor tag.
             */
            {
                name: 'link',
                process: (textToProcess, replacement) =>
                    unmaskMediaTagBrackets(this.modifyTextForUrlLinks(MARKDOWN_LINK_REGEX, maskMediaTagBrackets(textToProcess), replacement as ReplacementFn)),
                replacement: (_extras, match, g1, g2) => {
                    if (!g1.trim()) {
                        return match;
                    }
                    return `<a href="${Str.sanitizeURL(g2)}" target="_blank" rel="noreferrer noopener">${g1.trim()}</a>`;
                },
                rawInputReplacement: (_extras, match, g1, g2) => {
                    if (!g1.trim()) {
                        return match;
                    }
                    return `<a href="${Str.sanitizeURL(g2)}" data-raw-href="${g2}" data-link-variant="labeled" target="_blank" rel="noreferrer noopener">${g1}</a>`;
                },
                shouldSkipProcessing: (textToCheck) => !textToCheck.includes('.'),
            },

            /**
             * Apply the hereMention first because the string @here is still a valid mention for the userMention regex.
             * This ensures that the hereMention is always considered first, even if it is followed by a valid
             * userMention.
             *
             * Also, apply the mention rule after email/link to prevent mention appears in an email/link.
             */
            {
                name: 'hereMentions',
                regex: /([a-zA-Z0-9.!$%&+/=?^`{|}_-]?)(@here)([.!$%&+/=?^`{|}_-]?)(?=\b)(?!([\w'#%+-]*@(?:[a-z\d-]+\.)+[a-z]{2,}(?:\s|$|@here))|((?:(?!<a).)+)?<\/a>|[^<]*(<\/pre>|<\/code>))/gm,
                replacement: (_extras, match, g1, g2, g3) => {
                    if (!Str.isValidMention(match)) {
                        return match;
                    }
                    return `${g1}<mention-here>${g2}</mention-here>${g3}`;
                },
            },

            /**
             * A room mention is a string that starts with the '#' symbol and is followed by a valid room name.
             *
             * Note: We are allowing mentions in a format of #room-name The room name can contain any
             * combination of letters and hyphens
             */
            {
                name: 'reportMentions',
                regex: /(?<=^[*~_:]?|[ \n][*~_:]?|[:#])#[\p{Ll}0-9-]{1,99}(?![^<]*(?:<\/pre>|<\/code>|<\/a>))/gimu,
                replacement: (_extras, match) => {
                    // Only uppercase R identifies a base-62 report ID. A lowercase r can start a valid room name.
                    if (/^#R[A-Za-z0-9]{11}$/.test(match)) {
                        return match;
                    }
                    return `<mention-report>${match}</mention-report>`;
                },
            },

            /**
             * This regex matches a valid user mention in a string.
             * A user mention is a string that starts with the '@' symbol and is followed by a valid user's primary
             * login
             *
             * Note: currently we are only allowing mentions in a format of @+19728974297 (E.164 format phone number)
             * and @username@example.com The username can contain any combination of alphanumeric letters, numbers, and
             * underscores
             */
            {
                name: 'userMentions',
                regex: new RegExp(
                    `${Constants.CONST.REG_EXP.PRE_MENTION_TEXT_PART}(@${Constants.CONST.REG_EXP.EMAIL_PART}|@${Constants.CONST.REG_EXP.PHONE_PART})(?!((?:(?!<a).)+)?<\\/a>|[^<]*(<\\/pre>|<\\/code>))`,
                    'gim',
                ),
                replacement: (_extras, match, g1, g2) => {
                    const phoneNumberRegex = new RegExp(`^${Constants.CONST.REG_EXP.PHONE_PART}$`);
                    const mention = g2.slice(1);
                    const mentionWithoutSMSDomain = Str.removeSMSDomain(mention);
                    if (!Str.isValidMention(match) || (phoneNumberRegex.test(mentionWithoutSMSDomain) && !Str.isValidPhoneNumber(mentionWithoutSMSDomain))) {
                        return match;
                    }
                    const phoneRegex = new RegExp(`^@${Constants.CONST.REG_EXP.PHONE_PART}$`);
                    return `${g1}<mention-user>${g2}${phoneRegex.test(g2) ? `@${Constants.CONST.SMS.DOMAIN}` : ''}</mention-user>`;
                },
                rawInputReplacement: (_extras, match, g1, g2) => {
                    const phoneNumberRegex = new RegExp(`^${Constants.CONST.REG_EXP.PHONE_PART}$`);
                    const mention = g2.slice(1);
                    const mentionWithoutSMSDomain = Str.removeSMSDomain(mention);
                    if (!Str.isValidMention(match) || (phoneNumberRegex.test(mentionWithoutSMSDomain) && !Str.isValidPhoneNumber(mentionWithoutSMSDomain))) {
                        return match;
                    }
                    return `${g1}<mention-user>${g2}</mention-user>`;
                },
            },

            {
                name: 'hereMentionAfterUserMentions',
                regex: /(<\/mention-user>)(@here)(?=\b)/gm,
                replacement: '$1<mention-here>$2</mention-here>',
            },

            /**
             * Automatically link urls. Runs last of our linkers since we want anything manual to link before this,
             * and we do not want to break emails.
             */
            {
                name: 'autolink',

                process: (textToProcess, replacement, _shouldKeepRawInput, shouldEscapeText) => {
                    const regex = new RegExp(`(?![^<]*>|[^<>]*<\\/(?!h1>))([_*~]*?)${UrlPatterns.MARKDOWN_URL_REGEX}\\1(?!((?:(?!<a).)+)?<\\/a>|[^<]*(<\\/pre>|<\\/code>))`, 'gi');
                    // Raw HTML depends on complete-text lookaheads. Text without user-provided HTML can safely use the faster candidate scanner.
                    return this.modifyTextForUrlLinks(regex, textToProcess, replacement as ReplacementFn, canUseCandidateScanning(textToProcess, shouldEscapeText), true);
                },

                replacement: (_extras, _match, g1, g2) => {
                    const href = Str.sanitizeURL(g2);
                    return `${g1}<a href="${href}" target="_blank" rel="noreferrer noopener">${g2}</a>${g1}`;
                },
                rawInputReplacement: (_extras, _match, g1, g2) => {
                    const href = Str.sanitizeURL(g2);
                    return `${g1}<a href="${href}" data-raw-href="${g2}" data-link-variant="auto" target="_blank" rel="noreferrer noopener">${g2}</a>${g1}`;
                },
                shouldSkipProcessing: (textToCheck) => !textToCheck.includes('.'),
            },

            {
                name: 'quote',

                // We also want to capture a blank line before or after the quote so that we do not add extra spaces.
                // block quotes naturally appear on their own line. Blockquotes should not appear in code fences or
                // inline code blocks. A single prepending space should be stripped if it exists
                process: (textToProcess, replacement, shouldKeepRawInput = false) => {
                    const regex = /^(?:&gt;|>)+ +(?! )(?![^<]*(?:<\/pre>|<\/code>|<\/video>))([^\v\n\r]*)/gm;

                    let replacedText = replaceTextWithExtras(textToProcess, regex, EXTRAS_DEFAULT, replacement);
                    if (shouldKeepRawInput) {
                        return replacedText;
                    }

                    for (let i = this.maxQuoteDepth; i > 0; i--) {
                        replacedText = replacedText.replaceAll(`${'</blockquote>'.repeat(i)}\n${'<blockquote>'.repeat(i)}`, '\n');
                    }
                    replacedText = replacedText.replaceAll('</blockquote>\n', '</blockquote>');
                    return replacedText;
                },
                replacement: (_extras, g1) => {
                    const {replacedText} = this.replaceQuoteText(g1, false);
                    return `<blockquote>${replacedText || ' '}</blockquote>`;
                },
                rawInputReplacement: (_extras, g1) => {
                    const {replacedText, shouldAddSpace} = this.replaceQuoteText(g1, true);
                    return `<blockquote>${shouldAddSpace ? ' ' : ''}${replacedText}</blockquote>`;
                },
            },
            /**
             * Use \b in this case because it will match on words, letters,
             * and _: https://www.rexegg.com/regex-boundaries.html#wordboundary
             * Use [\s\S]* instead of .* to match newline
             */
            {
                name: 'italic',
                regex: /(<(pre|code|a|mention-user|video)[^>]*>(.*?)<\/\2>)|((\b_+|\b|(?<=_)(?<!\b[^\W_]*_))_((?![\s_])[\s\S]*?[^\s_](?<!\s))_(?![^\W_])(?![^<]*>)(?![^<]*(<\/pre>|<\/code>|<\/a>|<\/mention-user>|<\/video>)))/g,
                replacement: (_extras, match, html, tag, content, text, extraLeadingUnderscores, textWithinUnderscores) => {
                    // Skip any <pre>, <code>, <a>, <mention-user>, <video> tag contents
                    if (html) {
                        return html;
                    }

                    // If any tags are included inside underscores, ignore it. ie. _abc <pre>pre tag</pre> abc_
                    if (textWithinUnderscores.includes('</pre>') || containsNonPairTag(textWithinUnderscores)) {
                        return match;
                    }

                    if (String(textWithinUnderscores).match(`^${Constants.CONST.REG_EXP.MARKDOWN_EMAIL}`)) {
                        return `<em>${extraLeadingUnderscores}${textWithinUnderscores}</em>`;
                    }
                    return `${extraLeadingUnderscores}<em>${textWithinUnderscores}</em>`;
                },
            },

            /**
             * Automatically links emails that are not in a link. Runs before the autolinker as it will not link an
             * email that is in a link
             * Prevent emails from starting with [~_*]. Such emails should not be supported.
             */
            {
                name: 'autoEmail',
                regex: new RegExp(`([^\\w'#%+-]|^)${Constants.CONST.REG_EXP.MARKDOWN_EMAIL}(?!((?:(?!<a).)+)?<\\/a>|[^<>]*<\\/(?!em|h1|blockquote))`, 'gim'),
                replacement: '$1<a href="mailto:$2">$2</a>',
                rawInputReplacement: '$1<a href="mailto:$2" data-raw-href="$2" data-link-variant="auto">$2</a>',
                shouldSkipProcessing: (textToCheck) => !textToCheck.includes('@'),
            },

            /**
             * This regex matches a short user mention in a string.
             * A short-mention is a string that starts with the '@' symbol and is followed by a valid user's primary login without the email domain part
             * Ex: @john.doe, @user12345, but NOT @user@email.com
             *
             * Notes:
             * Phone is not a valid short mention.
             * In reality these "short-mentions" are just possible candidates, because the parser has no way of verifying if there exists a user named ex: @john.examplename.
             * The actual verification whether these mentions are pointing to real users is done in specific projects using ExpensiMark.
             * Nevertheless, "@john.examplename" is a correct possible short-mention, and so would be parsed.
             * This behaviour is similar to treating every user@something as valid user login.
             *
             * This regex will correctly preserve any @here mentions, the same way as "userMention" rule.
             */
            {
                name: 'shortMentions',

                regex: new RegExp(
                    `${Constants.CONST.REG_EXP.PRE_MENTION_TEXT_PART}(@(?=((?=[\\w]+[\\w'#%+-]*(?:\\.[\\w'#%+-]+)*)[\\w\\.'#%+-]{1,64}(?= |_|\\b))(?!([:\\/\\\\]))(?<end>.*))(?!here)\\S{1,254}(?=\\k<end>$))(?!((?:(?!<a).)+)?<\\/a>|[^<]*(<\\/pre>|<\\/code>|<\\/mention-user>|<\\/mention-here>))`,
                    'gim',
                ),
                replacement: (_extras, match, g1, g2) => {
                    if (!Str.isValidMention(match)) {
                        return match;
                    }
                    return `${g1}<mention-short>${g2}</mention-short>`;
                },
            },

            {
                name: 'hereMentionAfterShortMentions',
                regex: /(<\/mention-short>)(@here)(?=\b)/gm,
                replacement: '$1<mention-here>$2</mention-here>',
            },

            {
                // Use \B in this case because \b doesn't match * or ~.
                // \B will match everything that \b doesn't, so it works
                // for * and ~: https://www.rexegg.com/regex-boundaries.html#notb
                name: 'bold',
                process: processMarkdownRule(BOLD_MARKDOWN_REGEX, '*', canOpenBoldMarkdown),
                replacement: (_extras, match, g1, g2) => {
                    if (g1.includes('_')) {
                        return `${g1}<strong>${g2}</strong>`;
                    }

                    return g2.includes('</pre>') || containsNonPairTag(g2) ? match : `<strong>${g2}</strong>`;
                },
            },
            {
                name: 'strikethrough',
                process: processMarkdownRule(STRIKETHROUGH_MARKDOWN_REGEX, '~', canOpenStrikethroughMarkdown),
                replacement: (_extras, match, g1) => (g1.includes('</pre>') || containsNonPairTag(g1) ? match : `<del>${g1}</del>`),
            },
            {
                name: 'newline',
                regex: /\r?\n/g,
                replacement: '<br />',
            },
            {
                // We're removing <br /> because when </pre> and <br /> occur together, an extra line is added.
                name: 'replacepre',
                regex: /<\/pre>\s*<br\s*[/]?>/gi,
                replacement: '</pre>',
            },
            {
                // We're removing <br /> because when <h1> and <br /> occur together, an extra line is added.
                name: 'replaceh1br',
                regex: /<\/h1><br\s*[/]?>/gi,
                replacement: '</h1>',
            },
        ];

        /**
         * The rules for converting an HTML comment to markdown.
         * Order of rules is important
         */
        this.htmlToMarkdownRules = [
            // Used to Exclude tags
            {
                name: 'replacepre',
                regex: /<\/pre>(.)/gi,
                replacement: '</pre><br />$1',
            },
            {
                name: 'exclude',
                regex: new RegExp(['<(script|style)(?:"[^"]*"|\'[^\']*\'|[^\'">])*>([\\s\\S]*?)<\\/\\1>', '(?![^<]*(<\\/pre>|<\\/code>))(\n|\r\n)?'].join(''), 'gim'),
                replacement: '',
            },
            {
                name: 'nested',
                regex: /<(pre)(?:"[^"]*"|'[^']*'|[^'">])*><(div|code)(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)<\/\2><\/pre>/gi,
                replacement: '<pre>$3</pre>',
            },
            {
                name: 'newline',

                // Replaces open and closing <br><br/> tags with a single <br/>
                // Slack uses special <span> tag for empty lines instead of <br> tag
                pre: (inputString) =>
                    inputString
                        .replace('<br></br>', '<br/>')
                        .replace('<br><br/>', '<br/>')
                        .replaceAll(/(<tr.*?<\/tr>)/g, '$1<br/>')
                        .replace('<br/></tbody>', '')
                        .replace(SLACK_SPAN_NEW_LINE_TAG + SLACK_SPAN_NEW_LINE_TAG, '<br/><br/><br/>')
                        .replace(SLACK_SPAN_NEW_LINE_TAG, '<br/><br/>'),

                // Include the immediately followed newline as `<br>\n` should be equal to one \n.
                regex: /<br(?:"[^"]*"|'[^']*'|[^'"><])*>\n?/gi,
                replacement: '\n',
            },
            {
                name: 'heading1',
                regex: /[^\S\r\n]*<(h1)(?:"[^"]*"|'[^']*'|[^'">])*>(.*?)<\/\1>(?![^<]*(<\/pre>|<\/code>))/gi,
                replacement: '<h1># $2</h1>',
            },
            {
                name: 'listItem',
                regex: /\s*<(li)(?:"[^"]*"|'[^']*'|[^'">])*>(.*?)<\/\1>(?![^<]*(<\/pre>|<\/code>))\s*/gi,
                replacement: '<li>  $2</li>',
            },

            // Use [\s\S]* instead of .* to match newline
            {
                name: 'italic',
                regex: /<(em|i)\b(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)<\/\1>(?![^<]*(<\/pre>|<\/code>))/gi,
                replacement: '_$2_',
            },
            {
                name: 'bold',
                regex: /<(b|strong)\b(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)<\/\1>(?![^<]*(<\/pre>|<\/code>))/gi,
                replacement: (extras, match, tagName, innerContent) => {
                    // To check if style attribute contains bold font-weight
                    const isBoldFromStyle = (style: string | null) => {
                        if (!style) {
                            return false;
                        }
                        const normalizedStyle = style.replaceAll(/\s/g, '');
                        return normalizedStyle.includes('font-weight:bold;') || normalizedStyle.includes('font-weight:700;');
                    };

                    const updateSpacesAndWrapWithAsterisksIfBold = (content: string, isBold: boolean) => {
                        const trimmedContent = content.trim();
                        const leadingSpace = content.startsWith(' ') ? ' ' : '';
                        const trailingSpace = content.endsWith(' ') ? ' ' : '';
                        return isBold ? `${leadingSpace}*${trimmedContent}*${trailingSpace}` : content;
                    };

                    // Determine if the outer tag is bold
                    const fontWeightRegex = /style="([^"]*?\bfont-weight:\s*(\d+|bold|normal)[^"]*?)"/;
                    const styleAttributeMatch = match.match(fontWeightRegex);
                    const isFontWeightBold = isBoldFromStyle(styleAttributeMatch ? styleAttributeMatch[1] : null);
                    const isBold = styleAttributeMatch ? isFontWeightBold : tagName === 'b' || tagName === 'strong';

                    // Process nested spans with potential bold style
                    const processedInnerContent = innerContent.replaceAll(/<span(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)<\/span>/gi, (nestedMatch, nestedContent) => {
                        const nestedStyleMatch = nestedMatch.match(fontWeightRegex);
                        const isNestedBold = isBoldFromStyle(nestedStyleMatch ? nestedStyleMatch[1] : null);
                        return updateSpacesAndWrapWithAsterisksIfBold(nestedContent, isNestedBold);
                    });

                    return updateSpacesAndWrapWithAsterisksIfBold(processedInnerContent, isBold);
                },
            },
            {
                name: 'strikethrough',
                regex: /<(del|s)(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)<\/\1>(?![^<]*(<\/pre>|<\/code>))/gi,
                replacement: '~$2~',
            },
            {
                name: 'quote',
                regex: /<(blockquote|q)(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)<\/\1>(?![^<]*(<\/pre>|<\/code>))/gi,
                replacement: (_extras, _match, _g1, g2) => {
                    // We remove the line break before heading inside quote to avoid adding extra line
                    let resultString: string[] | string = g2
                        .replaceAll(/\n?(<h1># )/g, '$1')
                        .replaceAll(/(<h1>|<\/h1>)+/g, '\n')
                        // Replace trim() with manually removing line breaks at the beginning and end of the string to avoid adding extra lines
                        .replaceAll(/^(\n)+|(\n)+$/g, '')
                        .split('\n');

                    // Wrap each string in the array with <blockquote> and </blockquote>
                    resultString = resultString.map((line) => `<blockquote>${line}</blockquote>`);

                    resultString = resultString
                        .map((text) => {
                            let modifiedText = text;
                            let depth;
                            do {
                                depth = (modifiedText.match(/<blockquote>/gi) || []).length;
                                // Need (\s)? because the server usually sends a space character after <blockquote> so we need to consume it,
                                // avoid being redundant because it is added in the return part
                                modifiedText = modifiedText.replaceAll(/<blockquote>(\s)?/gi, '');
                                modifiedText = modifiedText.replaceAll(/<\/blockquote>/gi, '');
                            } while (/<blockquote>/i.test(modifiedText));
                            return `${'>'.repeat(depth)} ${modifiedText}`;
                        })
                        .join('\n');

                    // We want to keep <blockquote> tag here and let method replaceBlockElementWithNewLine to handle the line break later
                    return `<blockquote>${resultString}</blockquote>`;
                },
            },
            // Convert links and media while the code tags still mark their boundaries.
            {
                name: 'anchor',
                process: (html) =>
                    replaceHtmlElements(
                        html,
                        'a',
                        (attributes, label, start) => {
                            const href = findHtmlAttribute(attributes, 'href')?.value;
                            if (href === undefined) {
                                return undefined;
                            }

                            const email = href.startsWith('mailto:') ? href.slice(7) : '';
                            if (email === label) {
                                return email;
                            }

                            // Keep autolinks bare inside an incomplete Markdown link.
                            if (html.endsWith('](', start) && (href === label || href === `https://${label}`)) {
                                return label;
                            }

                            return `[${label}](${email || href})`;
                        },
                        true,
                    ),
            },

            {
                name: 'image',
                process: (html, extras) => replaceMediaWithMarkdown(html, 'img', extras),
            },

            {
                name: 'video',
                process: (html, extras) => replaceMediaWithMarkdown(html, 'video', extras),
            },
            {
                name: 'inlineCodeBlock',
                regex: /<(code)(?:"[^"]*"|'[^']*'|[^'">])*>(.*?)<\/\1>(?![^<]*(<\/pre>|<\/code>))/gi,
                replacement: '`$2`',
            },
            {
                name: 'codeFence',
                regex: /<(pre)(?:"[^"]*"|'[^']*'|[^'">])*>([\s\S]*?)(\n?)<\/\1>(?![^<]*(<\/pre>|<\/code>))/gi,
                replacement: (_extras, _match, _g1, g2) => `\`\`\`\n${g2}\n\`\`\``,
            },

            {
                name: 'reportMentions',
                regex: /<mention-report reportID="?(\d+)"?(?: *\/>|><\/mention-report>)/gi,
                replacement: (extras, _match, g1) => {
                    const reportToNameMap = extras.reportIDToName;
                    if (!reportToNameMap || !reportToNameMap[g1]) {
                        ExpensiMark.Log.alert('[ExpensiMark] Missing report name', {
                            reportID: g1,
                        });
                        return '#Hidden';
                    }

                    return reportToNameMap[g1];
                },
            },
            {
                name: 'userMention',
                regex: /(?:<mention-user accountID="?(\d+)"?(?: *\/>|><\/mention-user>))|(?:<mention-user>(.*?)<\/mention-user>)/gi,
                replacement: (extras, _match, g1, g2) => {
                    if (g1) {
                        const accountToNameMap = extras.accountIDToName;
                        if (!accountToNameMap || !accountToNameMap[g1]) {
                            ExpensiMark.Log.alert('[ExpensiMark] Missing account name', {
                                accountID: g1,
                            });
                            return '@Hidden';
                        }

                        return `@${Str.removeSMSDomain(extras.accountIDToName?.[g1] ?? '')}`;
                    }
                    return Str.removeSMSDomain(g2);
                },
            },
        ];

        /**
         * The list of rules to covert the HTML to text.
         * Order of rules is important
         */
        this.htmlToTextRules = [
            {
                name: 'breakline',
                regex: /<br[^>]*>/gi,
                replacement: '\n',
            },
            {
                name: 'removeStyle',
                regex: /<style>.*?<\/style>/gi,
                replacement: '',
            },

            // Convert attachments before the whitespace rules remove the <pre> boundaries.
            {
                name: 'image',
                process: (html) => replaceAttachmentsWithText(html, 'img'),
            },
            {
                name: 'video',
                process: (html) => replaceAttachmentsWithText(html, 'video'),
            },
            {
                name: 'otherAttachments',
                process: (html) => replaceAttachmentsWithText(html, 'a'),
            },
            {
                name: 'blockquoteWrapHeadingOpen',
                regex: /<blockquote><h1>/gi,
                replacement: '<blockquote>',
            },
            {
                name: 'blockquoteWrapHeadingClose',
                regex: /<\/h1><\/blockquote>/gi,
                replacement: '</blockquote>',
            },
            {
                name: 'blockElementOpen',
                regex: /(.|\s)<(blockquote|h1|pre)>/gi,
                replacement: '$1\n',
            },
            {
                name: 'blockElementClose',
                regex: /<\/(blockquote|h1|pre)>(.|\s)/gm,
                replacement: '\n$2',
            },
            {
                name: 'victoryChart',
                regex: /<VictoryChart\b[^>]*\/>|<VictoryChart\b[^>]*>[\s\S]*?<\/VictoryChart>/gi,
                replacement: '[chart]',
            },
            {
                name: 'reportMentions',
                regex: /<mention-report reportID="?(\d+)"?(?: *\/>|><\/mention-report>)/gi,
                replacement: (extras, _match, g1) => {
                    const reportToNameMap = extras.reportIDToName;
                    if (!reportToNameMap || !reportToNameMap[g1]) {
                        ExpensiMark.Log.alert('[ExpensiMark] Missing report name', {
                            reportID: g1,
                        });
                        return '#Hidden';
                    }

                    return reportToNameMap[g1];
                },
            },
            {
                name: 'userMention',
                regex: /(?:<mention-user accountID="?(\d+)"?(?: *\/>|><\/mention-user>))|(?:<mention-user>(.*?)<\/mention-user>)/gi,
                replacement: (extras, _match, g1, g2) => {
                    if (g1) {
                        const accountToNameMap = extras.accountIDToName;
                        if (!accountToNameMap || !accountToNameMap[g1]) {
                            ExpensiMark.Log.alert('[ExpensiMark] Missing account name', {
                                accountID: g1,
                            });
                            return '@Hidden';
                        }
                        return `@${Str.removeSMSDomain(extras.accountIDToName?.[g1] ?? '')}`;
                    }
                    return Str.removeSMSDomain(g2);
                },
            },
            {
                name: 'stripTag',
                regex: /(<([^>]+)>)/gi,
                replacement: '',
            },
        ];

        /**
         * The list of rules that we have to exclude in shouldKeepWhitespaceRules list.
         */
        this.whitespaceRulesToDisable = ['newline', 'replacepre', 'replacebr', 'replaceh1br'];

        /**
         * The list of rules that have to be applied when shouldKeepWhitespace flag is true.
         * @param rule - The rule to check.
         * @returns true if the rule should be applied, otherwise false.
         */
        this.filterRules = (rule: Rule) => !this.whitespaceRulesToDisable.includes(rule.name);

        /**
         * Filters rules to determine which should keep whitespace.
         * @returns The filtered rules.
         */
        this.shouldKeepWhitespaceRules = this.rules.filter(this.filterRules);

        /**
         * maxQuoteDepth is the maximum depth of nested quotes that we want to support.
         */
        this.maxQuoteDepth = 3;

        /**
         * currentQuoteDepth is the current depth of nested quotes that we are processing.
         */
        this.currentQuoteDepth = 0;
    }

    /**
     * Retrieves the HTML ruleset based on the provided filter rules, disabled rules, and shouldKeepRawInput flag.
     * @param filterRules - An array of rule names to filter the ruleset.
     * @param disabledRules - An array of rule names to disable in the ruleset.
     * @param shouldKeepRawInput - A boolean flag indicating whether to keep raw input.
     */
    getHtmlRuleset(filterRules: string[], disabledRules: string[], shouldKeepRawInput: boolean) {
        let rules = this.rules;
        const hasRuleName = (rule: Rule) => filterRules.includes(rule.name);
        const hasDisabledRuleName = (rule: Rule) => !disabledRules.includes(rule.name);
        if (shouldKeepRawInput) {
            rules = this.shouldKeepWhitespaceRules;
        }
        if (filterRules.length > 0) {
            rules = this.rules.filter(hasRuleName);
        }
        if (disabledRules.length > 0) {
            rules = rules.filter(hasDisabledRuleName);
        }
        return rules;
    }

    /**
     * Replaces markdown with html elements
     *
     * @param text - Text to parse as markdown
     * @param [options] - Options to customize the markdown parser
     * @param [options.filterRules=[]] - An array of name of rules as defined in this class.
     * If not provided, all available rules will be applied.
     * @param [options.shouldEscapeText=true] - Whether or not the text should be escaped
     * @param [options.disabledRules=[]] - An array of name of rules as defined in this class.
     * If not provided, all available rules will be applied. If provided, the rules in the array will be skipped.
     */
    replace(text: string, {filterRules = [], shouldEscapeText = true, shouldKeepRawInput = false, disabledRules = [], extras = EXTRAS_DEFAULT}: ReplaceOptions = {}): string {
        if (!text) {
            return '';
        }

        // Extract VictoryChart blocks to preserve their markup during processing.
        // Only safe for trusted server input - user input must be escaped to prevent XSS.
        const {text: textWithPlaceholders, tags: victoryChartTags} = shouldEscapeText ? {text, tags: [] as string[]} : extractVictoryChartTags(text);

        // This ensures that any html the user puts into the comment field shows as raw html
        let replacedText = shouldEscapeText ? Utils.escapeText(textWithPlaceholders) : textWithPlaceholders;
        const rules = this.getHtmlRuleset(filterRules, disabledRules, shouldKeepRawInput);

        const processRule = (rule: Rule) => {
            // Pre-process text before applying regex
            if (rule.pre) {
                replacedText = rule.pre(replacedText);
            }

            if (rule.shouldSkipProcessing && rule.shouldSkipProcessing(replacedText)) {
                return;
            }

            const replacement = shouldKeepRawInput && rule.rawInputReplacement ? rule.rawInputReplacement : rule.replacement;
            if ('process' in rule) {
                replacedText = rule.process(replacedText, replacement, shouldKeepRawInput, shouldEscapeText, extras);
            } else {
                replacedText = replaceTextWithExtras(replacedText, rule.regex, extras, replacement);
            }

            // Post-process text after applying regex
            if (rule.post) {
                replacedText = rule.post(replacedText);
            }
        };
        try {
            for (const rule of rules) {
                processRule(rule);
            }
        } catch (e) {
            ExpensiMark.Log.alert('Error replacing text with html in ExpensiMark.replace', {error: e});

            // We want to return text without applying rules if exception occurs during replacing
            return shouldEscapeText ? Utils.escapeText(text) : text;
        }

        return restoreVictoryChartTags(replacedText, victoryChartTags);
    }

    /**
     * Replaces valid URL matches and optionally narrows parsing to URL candidates.
     *
     * @param regex - The URL pattern used for the final match.
     * @param textToCheck - The text containing possible URLs.
     * @param replacement - The replacement applied to each accepted URL.
     * @param shouldScanForUrls - Whether to scan URL candidates before running the regex.
     * @param shouldRejectPartialHostnameMatches - Whether to mask invalid URL ranges before matching.
     * @param followingText - Text after the candidate that the regex needs to distinguish URLs from emails.
     */
    modifyTextForUrlLinks(regex: RegExp, textToCheck: string, replacement: ReplacementFn, shouldScanForUrls = false, shouldRejectPartialHostnameMatches = false, followingText = ''): string {
        if (shouldScanForUrls) {
            const candidates = findUrlCandidates(textToCheck);
            if (candidates.length === 0) {
                return textToCheck;
            }

            const output = [];
            const candidateRegex = regex;
            let outputStart = 0;

            for (const {start, end} of candidates) {
                const candidate = textToCheck.slice(start, end);
                // A shortened candidate can end at an email's local part, so keep its domain visible to the regex.
                const contextEnd = textToCheck[end] === '@' ? findHostnameEnd(textToCheck, end + 1) : end;
                candidateRegex.lastIndex = 0;
                output.push(textToCheck.slice(outputStart, start));
                output.push(this.modifyTextForUrlLinks(candidateRegex, candidate, replacement, false, shouldRejectPartialHostnameMatches, textToCheck.slice(end, contextEnd)));
                outputStart = end;
            }

            output.push(textToCheck.slice(outputStart));
            return output.join('');
        }

        const matchingRegex = regex;
        const textWithContext = textToCheck + followingText;
        const invalidUrlRanges = shouldRejectPartialHostnameMatches ? findInvalidUrlRanges(textWithContext) : [];
        const maskedText = invalidUrlRanges.length > 0 ? maskInvalidUrlRanges(textWithContext, invalidUrlRanges) : textWithContext;
        const textToMatch = maskedText.slice(0, textToCheck.length);
        const contextRegex = followingText || invalidUrlRanges.length > 0 ? new RegExp(regex.source, regex.flags.replace('g', 'y')) : undefined;
        let match = matchingRegex.exec(textToMatch);
        let replacedText = '';
        let startIndex = 0;
        while (match !== null) {
            const matchEnd = match.index + match[0].length;
            if (contextRegex && (textWithContext[matchEnd] === '@' || (followingText.length > 0 && matchEnd === textToCheck.length))) {
                // Check the original context so masking cannot turn an email's local part into a URL.
                contextRegex.lastIndex = match.index;
                const contextMatch = contextRegex.exec(textWithContext);
                if (contextMatch === null || contextMatch[0].length < match[0].length) {
                    match = matchingRegex.exec(textToMatch);
                    continue;
                }
            }

            let url = match[2];
            const urlEnd = findUrlEndBeforeUnmatchedParenthesis(url, 0, url.length);
            if (urlEnd < url.length) {
                match[0] = match[0].slice(0, match[0].length - (url.length - urlEnd));
                url = url.slice(0, urlEnd);
            }

            // Because we are removing ) parenthesis, some special characters that shouldn't be in the href are in the href
            // For example google.com/toto.) is accepted by the regular expression above and we remove the ) parenthesis, so the link becomes google.com/toto. which is not a valid link
            // In that case we should also remove the "."
            // Those characters should only be remove from the url if this url doesn't have a parameter or a fragment
            if (!url.includes('?') && !url.includes('#')) {
                let numberOfCharsToRemove = 0;

                for (let i = url.length - 1; i >= 0; i--) {
                    if (Constants.CONST.SPECIAL_CHARS_TO_REMOVE.includes(url[i])) {
                        numberOfCharsToRemove++;
                    } else {
                        break;
                    }
                }
                if (numberOfCharsToRemove) {
                    match[0] = match[0].substring(0, match[0].length - numberOfCharsToRemove);
                    url = url.substring(0, url.length - numberOfCharsToRemove);
                }
            }

            replacedText = replacedText.concat(textToCheck.substr(startIndex, match.index - startIndex));

            // We want to avoid matching domains in email addresses so we don't render them as URLs,
            // but we need to check if there are valid URLs after the email address and render them accordingly,
            // e.g. test@expensify.com/https://www.test.com
            let isDoneMatching = false;
            let shouldApplyAutoLinkAgain = true;

            // If we find a URL with a leading @ sign, we need look for other domains in the rest of the string
            if (match.index !== 0 && textToCheck[match.index - 1] === '@') {
                const domainRegex = /^(([a-z-0-9]+\.)+[a-z]{2,})(\S*)/i;
                const domainMatch = domainRegex.exec(url);

                // If we find another domain in the remainder of the string, we apply the auto link rule again and set a flag to avoid re-doing below.
                if (domainMatch !== null && domainMatch[3] !== '') {
                    replacedText = replacedText.concat(domainMatch[1] + this.replace(domainMatch[3], {filterRules: ['autolink']}));
                    shouldApplyAutoLinkAgain = false;
                } else {
                    // Otherwise, we're done applying rules
                    isDoneMatching = true;
                }
            }

            // We don't want to apply link rule if match[1] contains the code block inside the [] of the markdown e.g. [```example```](https://example.com)
            // or if match[1] is multiline text preceeded by markdown heading, e.g., # [example\nexample\nexample](https://example.com)
            if (isDoneMatching || match[1].includes('</pre>') || match[1].includes('</h1>')) {
                replacedText = replacedText.concat(textToCheck.substr(match.index, match[0].length));
            } else if (shouldApplyAutoLinkAgain) {
                const urlRegex = new RegExp(`^${UrlPatterns.LOOSE_URL_REGEX}$|^${UrlPatterns.URL_REGEX}$`, 'i');

                // `match[1]` contains the text inside the [] of the markdown e.g. [example](https://example.com)
                // At the entry of function this.replace, text is already escaped due to the rules that precede the link
                // rule (eg, codeFence, inlineCodeBlock, email), so we don't need to escape the text again here.
                // If the text `match[1]` exactly matches a URL, we skip translating the filterRules
                // So that special characters such as ['_', '*', '~'] are preserved in the text.
                const linkText = urlRegex.test(match[1])
                    ? match[1]
                    : this.replace(match[1], {
                          filterRules: ['bold', 'strikethrough', 'italic', 'newline'],
                          shouldEscapeText: false,
                      });
                replacedText = replacedText.concat(replacement(EXTRAS_DEFAULT, match[0], linkText, url));
            }
            startIndex = match.index + match[0].length;

            // Now we move to the next match that the js regex found in the text
            match = matchingRegex.exec(textToMatch);
        }
        if (startIndex < textToCheck.length) {
            replacedText = replacedText.concat(textToCheck.substr(startIndex));
        }
        return replacedText;
    }

    /**
     * Checks matched Emails for validity and replace valid links with html elements
     */
    modifyTextForEmailLinks(regex: RegExp, textToCheck: string, replacement: ReplacementFn, shouldKeepRawInput: boolean): string {
        let match = regex.exec(textToCheck);
        let replacedText = '';
        let startIndex = 0;

        while (match !== null) {
            replacedText = replacedText.concat(textToCheck.substr(startIndex, match.index - startIndex));

            // `match[1]` contains the text inside []. Text is already escaped due to the rules
            // that precede the link rule (eg, codeFence, inlineCodeBlock, email).
            const linkText = this.replace(match[1], {
                filterRules: ['bold', 'strikethrough', 'italic'],
                shouldEscapeText: false,
            });

            // rawInputReplacement needs to be called with additional parameters from match
            const replacedMatch = shouldKeepRawInput ? replacement(EXTRAS_DEFAULT, match[0], linkText, match[2], match[3]) : replacement(EXTRAS_DEFAULT, match[0], linkText, match[3]);
            replacedText = replacedText.concat(replacedMatch);
            startIndex = match.index + match[0].length;

            // Line breaks (`\n`) followed by empty contents are already removed
            // but line breaks inside contents should be parsed to <br/> to skip `autoEmail` rule
            replacedText = this.replace(replacedText, {
                filterRules: ['newline'],
                shouldEscapeText: false,
            });

            // Now we move to the next match that the js regex found in the text
            match = regex.exec(textToCheck);
        }
        if (startIndex < textToCheck.length) {
            replacedText = replacedText.concat(textToCheck.substr(startIndex));
        }
        return replacedText;
    }

    /**
     * Unpacks nested quote HTML tags that have been packed by the 'quote' rule in this.rules for shouldKeepRawInput = false
     *
     * For example, it parses the following HTML:
     * <blockquote>
     *     quote 1
     *    <blockquote>
     *      quote 2
     *    </blockquote>
     *    quote 3
     * </blockquote>
     *
     * into:
     * <blockquote> quote 1</blockquote>
     * <blockquote><blockquote> quote 2</blockquote>
     * <blockquote> quote 3</blockquote>
     *
     * Note that there will always be only a single closing tag, even if multiple opening tags exist.
     * Only one closing tag is needed to detect if a nested quote has ended.
     */
    static unpackNestedQuotes(text: string): string {
        let parsedText = text.replaceAll(/((<\/blockquote>)+(<br \/>)?)|(<br \/>)/g, (match) => `${match}</split>`);
        const splittedText = parsedText.split('</split>');
        if (splittedText.length > 0 && splittedText[splittedText.length - 1] === '') {
            splittedText.pop();
        }

        let count = 0;
        parsedText = splittedText
            .map((line) => {
                const hasBR = line.endsWith('<br />');
                if (line === '' && count === 0) {
                    return '';
                }

                const textLine = line.replaceAll(/(<br \/>)$/g, '');
                if (textLine.startsWith('<blockquote>')) {
                    count += (textLine.match(/<blockquote>/g) || []).length;
                }
                if (textLine.endsWith('</blockquote>')) {
                    count -= (textLine.match(/<\/blockquote>/g) || []).length;
                    if (count > 0) {
                        return `${textLine}${'<blockquote>'.repeat(count)}`;
                    }
                }

                if (count > 0) {
                    return `${textLine}${'</blockquote>'}${'<blockquote>'.repeat(count)}`;
                }

                return textLine + (hasBR ? '<br />' : '');
            })
            .join('');

        return parsedText;
    }

    /**
     * Replaces HTML with markdown
     */
    htmlToMarkdown(htmlString: string, extras: Extras = EXTRAS_DEFAULT): string {
        if (!htmlString) {
            return '';
        }

        let generatedMarkdown = htmlString;
        const body = /<(body)(?:"[^"]*"|'[^']*'|[^'"><])*>(?:\n|\r\n)?([\s\S]*?)(?:\n|\r\n)?<\/\1>(?![^<]*(<\/pre>|<\/code>))/im;
        const parseBodyTag = generatedMarkdown.match(body);

        // If body tag is found then use the content of body rather than the whole HTML
        if (parseBodyTag) {
            generatedMarkdown = parseBodyTag[2];
        }
        generatedMarkdown = ExpensiMark.unpackNestedQuotes(generatedMarkdown);

        // Extract VictoryChart blocks before HTML stripping, then restore them.
        const {text: textWithPlaceholders, tags: victoryChartTags} = extractVictoryChartTags(generatedMarkdown);
        generatedMarkdown = textWithPlaceholders;

        for (const rule of this.htmlToMarkdownRules) {
            if ('process' in rule) {
                generatedMarkdown = rule.process(generatedMarkdown, extras);
                continue;
            }

            // Pre-processes input HTML before applying regex
            if (rule.pre) {
                generatedMarkdown = rule.pre(generatedMarkdown);
            }

            generatedMarkdown = replaceTextWithExtras(generatedMarkdown, rule.regex, extras, rule.replacement);
        }
        const decoded = Str.htmlDecode(replaceBlockElementWithNewLine(generatedMarkdown));
        return restoreVictoryChartTags(decoded, victoryChartTags);
    }

    /**
     * Convert HTML to text
     */
    htmlToText(htmlString: string, extras: Extras = EXTRAS_DEFAULT): string {
        let replacedText = htmlString;
        for (const rule of this.htmlToTextRules) {
            replacedText = 'process' in rule ? rule.process(replacedText, extras) : replaceTextWithExtras(replacedText, rule.regex, extras, rule.replacement);
        }

        // Unescaping because the text is escaped in 'replace' function
        // We use 'htmlDecode' instead of 'unescape' to replace entities like '&#32;'
        replacedText = Str.htmlDecode(replacedText);
        return replacedText;
    }

    /**
     * Main text to html 'quote' parsing logic.
     * Removes &gt;( ) from text and recursively calls replace function to process nested quotes and build blockquote HTML result.
     * @param shouldKeepRawInput determines if the raw input should be kept for nested quotes.
     */
    replaceQuoteText(text: string, shouldKeepRawInput: boolean): {replacedText: string; shouldAddSpace: boolean} {
        let isStartingWithSpace = false;
        const handleMatch = (_match: string, g2: string) => {
            isStartingWithSpace = !!g2;
            return '';
        };
        const textToReplace = text.replaceAll(/^(?:&gt;|>)( )?/gm, handleMatch);
        const filterRules = ['heading1'];
        // If we don't reach the max quote depth, we allow the recursive call to process other possible quotes
        if (this.currentQuoteDepth < this.maxQuoteDepth - 1 && !isStartingWithSpace) {
            filterRules.push('quote');
            this.currentQuoteDepth++;
        }
        const replacedText = this.replace(textToReplace, {
            filterRules,
            shouldEscapeText: false,
            shouldKeepRawInput,
        });
        this.currentQuoteDepth = 0;

        return {replacedText, shouldAddSpace: isStartingWithSpace};
    }

    getAttributeCache = resolveAttributeCache;

    replaceBlockElementWithNewLine = replaceBlockElementWithNewLine;

    containsNonPairTag = containsNonPairTag;

    truncateHTML = truncateHTML;

    /**
     * @returns array or undefined if exception occurs when executing regex matching
     */
    extractLinksInMarkdownComment(comment: string): string[] | undefined {
        try {
            const htmlString = this.replace(comment, {filterRules: ['link']});
            // We use same anchor tag template as link and autolink rules to extract link
            const regex = new RegExp(`<a href="${UrlPatterns.MARKDOWN_URL_REGEX}" target="_blank" rel="noreferrer noopener">`, 'gi');
            const matches = [...htmlString.matchAll(regex)];

            // Element 1 from match is the regex group if it exists which contains the link URLs
            const sanitizeMatch = (match: RegExpExecArray) => Str.sanitizeURL(match[1]);
            const links = matches.map(sanitizeMatch);
            return links;
        } catch (e) {
            ExpensiMark.Log.alert('Error parsing url in ExpensiMark.extractLinksInMarkdownComment', {error: e});
            return undefined;
        }
    }

    /**
     * Compares two markdown comments and returns a list of the links removed in a new comment.
     */
    getRemovedMarkdownLinks(oldComment: string, newComment: string): string[] {
        const linksInOld = this.extractLinksInMarkdownComment(oldComment);
        const linksInNew = this.extractLinksInMarkdownComment(newComment);
        return linksInOld === undefined || linksInNew === undefined ? [] : linksInOld.filter((link) => !linksInNew.includes(link));
    }

    /**
     * Escapes the content of an HTML attribute value
     * @param content - string content that possible contains HTML
     * @returns original MD content escaped for use in HTML attribute value
     */
    escapeAttributeContent(content: string): string {
        let originalContent = this.htmlToMarkdown(content);
        if (content === originalContent) {
            return content;
        }

        // When the attribute contains HTML and is converted back to MD we need to re-escape it to avoid
        // illegal attribute value characters like `," or ' which might break the HTML
        originalContent = Str.replaceAll(originalContent, '\n', '');
        return Utils.escapeText(originalContent);
    }
}
