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

import { beforeEach, describe, expect, it, Mocked, vi, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptorsFromDi } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { MatDialog } from '@angular/material/dialog';
import { NGXLogger } from 'ngx-logger';
import { MessageDialogService, SubmitDialogProps } from '@gematik/demis-portal-core-library';
import { FileService } from './file.service';
import { FhirBedOccupancyService } from './fhir-bed-occupancy.service';
import { environment } from '../../../environments/environment';
import { BedOccupancy } from 'src/api/notification';
import { BedOccupancyFormModel } from '../models/bed-occupancy-form-model';

describe('FhirBedOccupancyService', () => {
  let service: FhirBedOccupancyService;
  let httpMock: HttpTestingController;

  let messageDialogService: Mocked<MessageDialogService>;
  let fileService: Mocked<FileService>;
  let logger: Mocked<NGXLogger>;
  let matDialog: Mocked<MatDialog>;

  beforeEach(() => {
    environment.bedOccupancyConfig = {
      production: false,
      pathToGateway: '/gateway/notification/api/ng/reports/bedOccupancy',
      pathToHospitalLocations: '/services/hospital-locations',
      ngxLoggerConfig: { level: 1, disableConsoleLogging: false, serverLogLevel: 0 },
      featureFlags: {},
    };
  });

  beforeEach(() => {
    messageDialogService = {
      showSpinnerDialog: vi.fn(),
      closeSpinnerDialog: vi.fn(),
      showSubmitDialog: vi.fn(),
      showErrorDialog: vi.fn(),
      extractMessageFromError: vi.fn(),
    } as unknown as Mocked<MessageDialogService>;
    fileService = {
      getFileNameByNotificationType: vi.fn(),
    } as unknown as Mocked<FileService>;
    logger = {
      error: vi.fn(),
    } as unknown as Mocked<NGXLogger>;
    matDialog = {
      open: vi.fn(),
    } as unknown as Mocked<MatDialog>;

    TestBed.configureTestingModule({
      providers: [
        FhirBedOccupancyService,
        provideHttpClient(withInterceptorsFromDi()),
        provideHttpClientTesting(),
        { provide: MessageDialogService, useValue: messageDialogService },
        { provide: FileService, useValue: fileService },
        { provide: NGXLogger, useValue: logger },
        { provide: MatDialog, useValue: matDialog },
      ],
    });

    service = TestBed.inject(FhirBedOccupancyService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it.each([
    ['None', undefined],
    ['Mrs', 'Mrs'],
    ['Mr', 'Mr'],
  ] as const)('maps form salutation %s to %s in the outgoing JSON', (salutation, expectedSalutation) => {
    const model: BedOccupancyFormModel = {
      notifierFacility: { contact: { salutation, firstname: 'Homer', lastname: 'Simpson' } },
      bedOccupancyQuestion: {},
    };

    service.submitNotification(service.transformData(model));

    const request = httpMock.expectOne(environment.pathToBedOccupancy);
    const payload = JSON.parse(request.request.body) as BedOccupancy;
    expect(payload.notifierFacility.contact).toStrictEqual({
      firstname: 'Homer',
      lastname: 'Simpson',
      ...(expectedSalutation !== undefined && { salutation: expectedSalutation }),
    });
    expect(model.notifierFacility.contact.salutation).toBe(salutation);
    request.flush({ message: 'Test-only response' }, { status: 400, statusText: 'Bad Request' });
  });

  it.each(['', 'honeypot-probe'])('preserves honeypot value "%s" in the outgoing JSON request', honeypotValue => {
    const model: BedOccupancyFormModel = {
      notifierFacility: {
        oneTimeCode: honeypotValue,
        contacts: { phoneNumbers: [], emailAddresses: [] },
      },
      bedOccupancyQuestion: {},
    };

    service.submitNotification(service.transformData(model));

    const request = httpMock.expectOne(environment.pathToBedOccupancy);
    expect(request.request.method).toBe('POST');
    const payload = JSON.parse(request.request.body) as BedOccupancy;
    expect(payload.notifierFacility.oneTimeCode).toBe(honeypotValue);
    request.flush({ message: 'Test-only response' }, { status: 400, statusText: 'Bad Request' });
  });

  it('should post notification and show submit dialog on success', () => {
    const notification = {} as unknown as BedOccupancy;
    const mockFileName = 'bed-occupancy.pdf';
    const mockResponseBody = {
      content: 'BASE64CONTENT',
      authorEmail: 'author@example.org',
      notificationId: 'id-123',
      timestamp: '2025-01-01T00:00:00Z',
    };
    fileService.getFileNameByNotificationType.mockReturnValue(mockFileName);

    service.submitNotification(notification);

    const req = httpMock.expectOne(environment.pathToBedOccupancy);
    expect(req.request.method).toBe('POST');
    expect(typeof req.request.body).toBe('string');

    req.flush(mockResponseBody, { status: 200, statusText: 'OK' });

    expect(messageDialogService.showSpinnerDialog).toHaveBeenCalled();
    expect(messageDialogService.closeSpinnerDialog).toHaveBeenCalled();

    expect(fileService.getFileNameByNotificationType).toHaveBeenCalledWith(notification);

    expect(messageDialogService.showSubmitDialog).toHaveBeenCalledTimes(1);
    const submitArg = messageDialogService.showSubmitDialog.mock.calls.at(-1)![0] as SubmitDialogProps;
    expect(submitArg.authorEmail).toBe(mockResponseBody.authorEmail);
    expect(submitArg.fileName).toBe(mockFileName);
    expect(submitArg.notificationId).toBe(mockResponseBody.notificationId);
    expect(submitArg.timestamp).toBe(mockResponseBody.timestamp);
    expect(submitArg.href).toBe('data:application/actet-stream;base64,' + encodeURIComponent(mockResponseBody.content));
  });

  it('should show error dialog with validation errors on error response', () => {
    const notification = {} as unknown as BedOccupancy;

    service.submitNotification(notification);

    const req = httpMock.expectOne(environment.pathToBedOccupancy);
    expect(req.request.method).toBe('POST');

    const validationErrors = [{ message: 'Field A missing' }, { message: 'Field B invalid' }];
    req.flush(
      { validationErrors },
      {
        status: 400,
        statusText: 'Bad Request',
      }
    );

    expect(logger.error).toHaveBeenCalled();
    expect(messageDialogService.closeSpinnerDialog).toHaveBeenCalled();

    expect(messageDialogService.showErrorDialog).toHaveBeenCalledTimes(1);
    const errorArg = messageDialogService.showErrorDialog.mock.calls.at(-1)![0] as {
      errorTitle: string;
      errors: { text: string; queryString: string }[];
    };
    expect(errorArg.errorTitle).toContain('Meldung konnte nicht zugestellt werden');
    expect(errorArg.errors.length).toBe(2);
    expect(errorArg.errors[0].text).toBe('Field A missing');
    expect(errorArg.errors[1].text).toBe('Field B invalid');
  });

  it('should show error dialog with extracted message when no validation errors', () => {
    const notification = {} as unknown as BedOccupancy;
    const errorMessage = 'Es ist ein Fehler aufgetreten';
    messageDialogService.extractMessageFromError.mockReturnValue(errorMessage);

    service.submitNotification(notification);

    const req = httpMock.expectOne(environment.pathToBedOccupancy);
    expect(req.request.method).toBe('POST');

    req.flush(
      { any: 'payload' },
      {
        status: 500,
        statusText: 'Server Error',
      }
    );

    expect(logger.error).toHaveBeenCalled();
    expect(messageDialogService.closeSpinnerDialog).toHaveBeenCalled();

    expect(messageDialogService.showErrorDialog).toHaveBeenCalledTimes(1);
    const errorArg = messageDialogService.showErrorDialog.mock.calls.at(-1)![0] as {
      errorTitle: string;
      errors: { text: string; queryString: string }[];
    };
    expect(errorArg.errors.length).toBe(1);
    expect(errorArg.errors[0].text).toBe(errorMessage);
  });

  describe('extractErrorDetails', () => {
    it('extractErrorDetails should map validation errors', () => {
      const validationErrors = [
        { message: 'VE1', severity: 'error' },
        { message: 'VE2', severity: 'warning' },
      ];
      const err = { error: { validationErrors } };
      const result = (service as any).extractErrorDetails(err);
      expect(result).toEqual([
        { text: 'VE1', queryString: 'VE1', severity: 'error' },
        { text: 'VE2', queryString: 'VE2', severity: 'warning' },
      ]);
    });
  });
});
