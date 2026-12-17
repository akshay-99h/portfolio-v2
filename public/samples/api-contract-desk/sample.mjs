const shipment = {
  parameters: [
    {
      name: "shipmentId",
      in: "path",
      required: true,
      schema: { type: "string" },
    },
  ],
  get: {
    summary: "Read a shipment",
    responses: { 200: { description: "Shipment details" } },
  },
};

export const baselineSample = {
  openapi: "3.1.0",
  info: { title: "Dispatch API", version: "1.4.0" },
  paths: {
    "/v1/shipments": {
      get: {
        summary: "List shipments",
        responses: { 200: { description: "Shipment list" } },
      },
    },
    "/v1/shipments/{shipmentId}": shipment,
    "/v1/shipments/{shipmentId}/label": {
      parameters: shipment.parameters,
      get: {
        summary: "Download a label",
        responses: { 200: { description: "Shipping label" } },
      },
    },
  },
};

export const proposedSample = {
  ...baselineSample,
  info: { title: "Dispatch API", version: "1.5.0" },
  paths: {
    "/v1/shipments": {
      get: {
        ...baselineSample.paths["/v1/shipments"].get,
        parameters: [
          {
            name: "warehouse",
            in: "query",
            required: true,
            schema: { type: "string" },
          },
        ],
      },
    },
    "/v1/shipments/{shipmentId}": shipment,
    "/v1/shipments/{shipmentId}/events": {
      parameters: shipment.parameters,
      get: {
        summary: "List tracking events",
        responses: { 200: { description: "Tracking events" } },
      },
    },
  },
};
