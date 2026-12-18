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

import { Component, computed, inject, OnInit } from '@angular/core';
import {
  type ClipboardImportResult,
  createStepContent,
  MaxHeightContentContainerComponent,
  PasteBoxComponent,
  provideStepNavigation,
  SideNavigationComponent,
} from '@gematik/demis-portal-core-library';
import { BedOccupancyNotificationService } from './services/bed-occupancy-notification.service';
import { NotifierFacilityComponent } from './notifier-facility/notifier-facility.component';
import { BedOccupancyQuestionComponent } from './bed-occupancy-question/bed-occupancy-question.component';
import { getStepData } from './step-data';
import { BedOccupancyClipboardDataService } from '../bed-occupancy/services/clipboard/bed-occupancy-clipboard-data.service';
import { BedOccupancyQuestionClipboard, NOTIFIER_SALUTATION_CLIPBOARD_KEY } from './services/clipboard/clipboard-enums';
import { HexhexbuttonComponent } from '../shared/components/hexhexbutton/hexhexbutton.component';
import { bedOccupancyDummyData } from '../bed-occupancy/common/dummyData';
import { FormlyModule } from '@ngx-formly/core';
import { environment } from 'src/environments/environment';
import { ExtendedSalutationEnum } from '../shared/models/bed-occupancy-form-model';

@Component({
  selector: 'app-bed-occupancy',
  imports: [MaxHeightContentContainerComponent, SideNavigationComponent, PasteBoxComponent, HexhexbuttonComponent, FormlyModule],
  providers: [provideStepNavigation()],
  templateUrl: './bed-occupancy.component.html',
  styleUrl: './bed-occupancy.component.scss',
})
export class BedOccupancyComponent implements OnInit {
  readonly bedOccupancyNotificationService = inject(BedOccupancyNotificationService);
  readonly bedOccupancyClipboardDataService = inject(BedOccupancyClipboardDataService);
  readonly isPortalBedTextEnabled = environment.bedOccupancyConfig?.featureFlags?.FEATURE_FLAG_PORTAL_BED_TEXT ?? false;
  readonly importClipboardData = (clipboardData: Map<string, string>): ClipboardImportResult => {
    const bedKeys = new Set<string>(Object.values(BedOccupancyQuestionClipboard));
    const bedData = new Map(Array.from(clipboardData).filter(([key]) => bedKeys.has(key)));
    const salutation = Object.values(ExtendedSalutationEnum).find(value => value === clipboardData.get(NOTIFIER_SALUTATION_CLIPBOARD_KEY));
    const importedCount = bedData.size + (salutation === undefined ? 0 : 1);
    if (importedCount === 0) {
      return 'empty';
    }

    this.bedOccupancyNotificationService.patchFormData({
      ...(bedData.size > 0 && { bedOccupancyQuestion: this.bedOccupancyClipboardDataService.getBedOccupancyQuestionFromClipBoard(bedData) }),
      ...(salutation !== undefined && { notifierFacility: { contact: { salutation } } }),
    });
    return importedCount === clipboardData.size ? 'success' : 'partial';
  };

  private readonly stepContents = computed(() => [
    createStepContent({ component: NotifierFacilityComponent }),
    createStepContent({ component: BedOccupancyQuestionComponent }),
  ]);

  /**
   * Maps process steps to their corresponding content components
   */
  public readonly stepsMap = computed(() => {
    return new Map(getStepData(this.bedOccupancyNotificationService).map((step, index) => [step, this.stepContents()[index]]));
  });

  ngOnInit(): void {
    // no validation errors should be shown when first visiting the component
    this.bedOccupancyNotificationService.resetVisitedFlags();
  }

  handleHexHexChange() {
    this.bedOccupancyNotificationService.patchFormData({
      notifierFacility: bedOccupancyDummyData.notifierFacility,
      bedOccupancyQuestion: bedOccupancyDummyData.bedOccupancyQuestion,
    });
  }
}
