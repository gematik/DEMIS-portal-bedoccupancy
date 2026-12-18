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

import { BedOccupancyNotifierFacility, BedOccupancyQuestion, ContactPointInfo, FacilityInfo, PractitionerInfo } from 'src/api/notification';

/**
 * Recursively optional variant of `T`. Formly models are filled in step by step,
 * so nested objects are frequently present with only some of their keys.
 */
export type DeepPartial<T> = T extends (infer U)[] ? DeepPartial<U>[] : T extends object ? { [K in keyof T]?: DeepPartial<T[K]> } : T;

export interface ContactsFormModel {
  phoneNumbers?: ContactPointInfo[];
  emailAddresses?: ContactPointInfo[];
}

export type FacilityInfoFormModel = DeepPartial<FacilityInfo> & {
  ikNumber?: string;
};

// 'None' is hardcoded and not in the enum because it's only needed for the frontend
export const ExtendedSalutationEnum = {
  ...PractitionerInfo.SalutationEnum,
  None: 'None' as ExtendedSalutationType,
};

export type ExtendedSalutationType = PractitionerInfo.SalutationEnum | 'None';

export type NotifierFacilityFormModel = DeepPartial<Omit<BedOccupancyNotifierFacility, 'contact' | 'contacts' | 'facilityInfo'>> & {
  contact?: Omit<DeepPartial<PractitionerInfo>, 'salutation'> & { salutation?: ExtendedSalutationType };
  contacts?: ContactPointInfo[] | ContactsFormModel;
  facilityInfo?: FacilityInfoFormModel;
};

export interface BedOccupancyFormModel {
  notifierFacility?: NotifierFacilityFormModel;
  bedOccupancyQuestion?: DeepPartial<BedOccupancyQuestion>;
}
