export interface Metadata {
  shipmentType?: string;
  shipmentNumber?: string;
  sealine?: string;
  sealineName?: string;
  shippingStatus?: string;
  updatedAt?: string;
  warnings?: string[];
}

export interface Location {
  name?: string;
  state?: string;
  country?: string;
  countryCode?: string;
  locode?: string;
  timezone?: string;
}

export interface Vessel {
  name?: string;
  imo?: number;
  callSign?: string;
  mmsi?: number;
  flag?: string;
}

export interface Facility {
  name?: string;
  countryCode?: string;
  locode?: string;
  bicCode?: string;
  smdgCode?: string;
}

// Interface for a single event in a container's history
export interface ContainerEvent {
  location?: Location;
  facility?: Facility | null;
  description?: string;
  eventType?: string;
  eventCode?: string;
  status?: string;
  date?: string;
  isActual?: boolean;
  isAdditionalEvent?: boolean;
  routeType?: string;
  transportType?: string | null;
  vessel?: Vessel | null;
  voyage?: string | null;
}

// Interface for a single container
export interface Container {
  number?: string;
  isoCode?: string;
  sizeType?: string;
  status?: string;
  events?: ContainerEvent[];
}

export interface ApiResponse {
  metadata?: Metadata;
  locations?: Location[];
  vessels?: Vessel[];
  facilities?: Facility[];
  containers?: Container[];
}


