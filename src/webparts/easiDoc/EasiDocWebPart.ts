import * as React from 'react';
import * as ReactDom from 'react-dom';
import { Version } from '@microsoft/sp-core-library';
import {
  type IPropertyPaneConfiguration,
  PropertyPaneTextField
} from '@microsoft/sp-property-pane';
import { BaseClientSideWebPart } from '@microsoft/sp-webpart-base';
import { IReadonlyTheme } from '@microsoft/sp-component-base';
import { SPPermission } from '@microsoft/sp-page-context';

import { spfi, SPFI } from "@pnp/sp";
import { SPFx } from "@pnp/sp/behaviors/spfx";
import "@pnp/sp/webs";
import "@pnp/sp/lists";
import "@pnp/sp/items";
import "@pnp/sp/files";
import "@pnp/sp/folders";
import "@pnp/sp/search";
import "@pnp/sp/fields";

import * as strings from 'EasiDocWebPartStrings';
import EasiDoc from './components/EasiDoc';
import { IEasiDocProps } from './components/IEasiDocProps';

export interface IEasiDocWebPartProps {
  appName: string;
  appSubtitle: string;
  primaryColor: string;
  accentColor: string;
  documentLibraryName: string;
  copilotAgentUrl: string;
}

export default class EasiDocWebPart extends BaseClientSideWebPart<IEasiDocWebPartProps> {

  private _sp!: SPFI;

  public render(): void {
    const isAdmin = this.context.pageContext.web.permissions.hasPermission(SPPermission.manageWeb);
    const primary = this.properties.primaryColor || '#0078d4';
    const accent = this.properties.accentColor || '#d83b01';

    // Inject brand colors as CSS custom properties so they override the SP site theme
    this.domElement.style.setProperty('--easidoc-primary', primary);
    this.domElement.style.setProperty('--easidoc-primary-light', EasiDocWebPart._mixWithWhite(primary, 0.7));
    this.domElement.style.setProperty('--easidoc-primary-lighter', EasiDocWebPart._mixWithWhite(primary, 0.85));
    this.domElement.style.setProperty('--easidoc-primary-dark', EasiDocWebPart._darken(primary, 0.3));
    this.domElement.style.setProperty('--easidoc-accent', accent);

    // Measure top offset so the app fills exactly the remaining viewport (+ 4px buffer for SP page padding)
    const topOffset = this.domElement.getBoundingClientRect().top + 4;
    this.domElement.style.setProperty('--easidoc-top-offset', `${Math.round(topOffset)}px`);

    const element: React.ReactElement<IEasiDocProps> = React.createElement(
      EasiDoc,
      {
        spContext: this.context,
        sp: this._sp,
        hasTeamsContext: !!this.context.sdks.microsoftTeams,
        userDisplayName: this.context.pageContext.user.displayName,
        isAdmin,
        config: {
          appName: this.properties.appName || 'easi-doc',
          appSubtitle: this.properties.appSubtitle || 'Documentation Portal',
          primaryColor: primary,
          accentColor: accent,
          documentLibraryName: this.properties.documentLibraryName || 'EasiDocContent',
          copilotAgentUrl: this.properties.copilotAgentUrl || '',
        },
      }
    );

    ReactDom.render(element, this.domElement);
  }

  protected async onInit(): Promise<void> {
    await super.onInit();

    // Initialize PnP JS with SPFx context
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    this._sp = spfi().using(SPFx(this.context as any));
  }

  protected onThemeChanged(currentTheme: IReadonlyTheme | undefined): void {
    if (!currentTheme) {
      return;
    }

    const { semanticColors } = currentTheme;

    if (semanticColors) {
      this.domElement.style.setProperty('--bodyText', semanticColors.bodyText || null);
      this.domElement.style.setProperty('--link', semanticColors.link || null);
      this.domElement.style.setProperty('--linkHovered', semanticColors.linkHovered || null);
    }
  }

  private static _hexToRgb(hex: string): { r: number; g: number; b: number } {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result
      ? { r: parseInt(result[1], 16), g: parseInt(result[2], 16), b: parseInt(result[3], 16) }
      : { r: 0, g: 0, b: 0 };
  }

  private static _toHex(n: number): string {
    return Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0');
  }

  private static _mixWithWhite(hex: string, amount: number): string {
    const { r, g, b } = EasiDocWebPart._hexToRgb(hex);
    return `#${EasiDocWebPart._toHex(r + (255 - r) * amount)}${EasiDocWebPart._toHex(g + (255 - g) * amount)}${EasiDocWebPart._toHex(b + (255 - b) * amount)}`;
  }

  private static _darken(hex: string, amount: number): string {
    const { r, g, b } = EasiDocWebPart._hexToRgb(hex);
    return `#${EasiDocWebPart._toHex(r * (1 - amount))}${EasiDocWebPart._toHex(g * (1 - amount))}${EasiDocWebPart._toHex(b * (1 - amount))}`;
  }

  protected onDispose(): void {
    ReactDom.unmountComponentAtNode(this.domElement);
  }

  protected get dataVersion(): Version {
    return Version.parse('1.0');
  }

  protected getPropertyPaneConfiguration(): IPropertyPaneConfiguration {
    return {
      pages: [
        {
          header: {
            description: strings.PropertyPaneDescription
          },
          groups: [
            {
              groupName: strings.BasicGroupName,
              groupFields: [
                PropertyPaneTextField('appName', {
                  label: 'Application Name',
                  value: this.properties.appName || 'easi-doc',
                }),
                PropertyPaneTextField('appSubtitle', {
                  label: 'Subtitle',
                  value: this.properties.appSubtitle || 'Documentation Portal',
                }),
                PropertyPaneTextField('documentLibraryName', {
                  label: 'Document Library Name',
                  value: this.properties.documentLibraryName || 'EasiDocContent',
                }),
                PropertyPaneTextField('primaryColor', {
                  label: 'Primary Color (hex)',
                  value: this.properties.primaryColor || '#0078d4',
                }),
                PropertyPaneTextField('accentColor', {
                  label: 'Accent Color (hex)',
                  value: this.properties.accentColor || '#d83b01',
                }),
                PropertyPaneTextField('copilotAgentUrl', {
                  label: 'Copilot Agent URL',
                  description: 'SharePoint URL to a Copilot Studio agent. Leave blank to hide the button.',
                  value: this.properties.copilotAgentUrl || '',
                }),
              ]
            }
          ]
        }
      ]
    };
  }
}
