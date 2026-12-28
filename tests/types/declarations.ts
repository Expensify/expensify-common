import type API from 'expensify-common/API';
import type PageEvent from 'expensify-common/PageEvent';
import type CopyText from 'expensify-common/components/CopyText';
import type Combobox from 'expensify-common/components/form/element/combobox';
import type DropDown from 'expensify-common/components/form/element/dropdown';
import type DropDownItem from 'expensify-common/components/form/element/dropdownItem';
import type OnOffSwitch from 'expensify-common/components/form/element/onOffSwitch';
import type Switch from 'expensify-common/components/form/element/switch';

export const props: {
    copyText: ConstructorParameters<typeof CopyText>[0];
    combobox: ConstructorParameters<typeof Combobox>[0];
    dropdown: ConstructorParameters<typeof DropDown>[0];
    dropdownItem: ConstructorParameters<typeof DropDownItem>[0];
    onOffSwitch: ConstructorParameters<typeof OnOffSwitch>[0];
    switch: ConstructorParameters<typeof Switch>[0];
} = {
    copyText: {custom: true},
    combobox: {custom: true},
    dropdown: {custom: true},
    dropdownItem: {custom: true},
    onOffSwitch: {custom: true},
    switch: {custom: true},
};

export const apiOptions: Parameters<typeof API>[1] = {enhanceParameters: undefined};

export function checkPageEvent(createEvent: typeof PageEvent) {
    const subscription = createEvent('test', () => {});
    subscription.subscribe({});
    subscription.unsubscribe();
    return new createEvent('test', () => {});
}
