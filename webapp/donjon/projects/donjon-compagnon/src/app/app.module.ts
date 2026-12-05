import { LocationStrategy } from '@angular/common';
import { NgModule } from '@angular/core';
import { provideHttpClient, withInterceptorsFromDi, withXhr } from '@angular/common/http';

import { ApercuModule, CarteScenarioModule, DonjonModule, VisualisationModule } from 'donjon';
import { AppComponent } from './app.component';
import { BrowserModule } from '@angular/platform-browser';
import { CollapseModule } from 'ngx-bootstrap/collapse';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NoopLocationStrategy } from './noop-location-strategy';
import { STANDALONE_MODE } from '../environments/environment';
import { TooltipModule } from 'ngx-bootstrap/tooltip';

@NgModule({
  declarations: [
    AppComponent,
  ],
  bootstrap: [AppComponent],
  imports: [
    BrowserModule,
    CommonModule,
    FormsModule,
    CollapseModule,
    TooltipModule,
    DonjonModule,
    ApercuModule,
    VisualisationModule,
    CarteScenarioModule,
  ],
  providers: [
    ...(STANDALONE_MODE ? [{ provide: LocationStrategy, useClass: NoopLocationStrategy }] : []),
    provideHttpClient(withXhr(), withInterceptorsFromDi()),
  ],
})
export class AppModule { }
