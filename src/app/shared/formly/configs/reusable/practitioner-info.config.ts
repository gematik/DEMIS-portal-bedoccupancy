/*
    Copyright (c) 2026 gematik GmbH
    Licensed under the EUPL, Version 1.2 or - as soon they will be approved by the
    European Commission – subsequent versions of the EUPL (the "Licence").
    You may not use this work except in compliance with the Licence.
    You find a copy of the Licence in the "Licence" file or at
    https://joinup.ec.europa.eu/collection/eupl/eupl-text-eupl-12
    Unless required by applicable law or agreed to in writing,
    software distributed under the Licence is distributed on an "AS IS" basis,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either expressed or implied.
    In case of changes by gematik find details in the "Readme" file.
    See the Licence for the specific language governing permissions and limitations under the Licence.
    *******
    For additional notes and disclaimer from gematik and in case of changes by gematik,
    find details in the "Readme" file.
 */

import { ExtendedSalutationEnum } from 'src/app/shared/models/bed-occupancy-form-model';
import { FormlyConstants } from '../formly-constants';
import { formlyInputField, formlyRow } from './commons';

export const practitionerInfoFormConfigFields = formlyRow(
  [
    {
      id: 'salutation',
      type: 'select',
      key: 'salutation',
      className: FormlyConstants.COLMD6,
      props: {
        label: 'Anrede',
        options: [
          { value: ExtendedSalutationEnum.Mrs, label: 'Frau' },
          { value: ExtendedSalutationEnum.Mr, label: 'Herr' },
          { value: ExtendedSalutationEnum.None, label: 'Keine Anrede' },
        ],
        attributes: { autocomplete: 'honorific-prefix' },
      },
    },
    formlyInputField({
      key: 'prefix',
      className: FormlyConstants.COLMD6,
      props: {
        label: 'Titel',
        attributes: { autocomplete: 'honorific-suffix' },
      },
    }),
    formlyInputField({
      key: 'firstname',
      className: FormlyConstants.COLMD6,
      props: {
        label: 'Vorname',
        required: true,
        attributes: { autocomplete: 'given-name' },
      },
      validators: ['nonBlankValidator', 'textValidator'],
    }),
    formlyInputField({
      key: 'lastname',
      className: FormlyConstants.COLMD6,
      props: {
        label: 'Nachname',
        required: true,
        attributes: { autocomplete: 'family-name' },
      },
      validators: ['nonBlankValidator', 'textValidator'],
    }),
  ],
  'contact'
);
