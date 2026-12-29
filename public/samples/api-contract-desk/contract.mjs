const METHODS = new Set([
  "get",
  "put",
  "post",
  "delete",
  "options",
  "head",
  "patch",
  "trace",
]);
const LOCATIONS = new Set(["query", "header", "path", "cookie"]);
const MAX_INPUT_LENGTH = 2_000_000;

function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function atPointer(document, ref) {
  if (typeof ref !== "string" || !ref.startsWith("#/")) return undefined;
  let pointer;
  try {
    pointer = decodeURIComponent(ref.slice(2));
  } catch {
    return undefined;
  }
  let value = document;
  for (const part of pointer.split("/")) {
    const segment = part.replaceAll("~1", "/").replaceAll("~0", "~");
    if (!isRecord(value) || !Object.hasOwn(value, segment)) return undefined;
    value = value[segment];
  }
  return value;
}

function dereference(document, value) {
  const seen = new Set();
  while (isRecord(value) && Object.hasOwn(value, "$ref")) {
    const ref = value.$ref;
    if (seen.has(ref)) return undefined;
    seen.add(ref);
    value = atPointer(document, ref);
  }
  return value;
}

function readParameters(value, document, location) {
  const entries = new Map();
  if (value === undefined) return { entries, hasUnresolvedReference: false };
  if (!Array.isArray(value))
    throw new Error(`${location} parameters must be an array.`);
  let hasUnresolvedReference = false;
  for (const parameter of value) {
    const resolved = dereference(document, parameter);
    if (isRecord(parameter) && Object.hasOwn(parameter, "$ref") && !resolved) {
      hasUnresolvedReference = true;
      continue;
    }
    if (
      !isRecord(resolved) ||
      typeof resolved.name !== "string" ||
      !resolved.name ||
      !LOCATIONS.has(resolved.in)
    ) {
      throw new Error(
        `${location} contains a parameter without a valid name and location.`,
      );
    }
    if (
      resolved.required !== undefined &&
      typeof resolved.required !== "boolean"
    ) {
      throw new Error(
        `${location} contains a parameter with a non-boolean required field.`,
      );
    }
    const name =
      resolved.in === "header" ? resolved.name.toLowerCase() : resolved.name;
    const id = `${resolved.in}:${name}`;
    if (entries.has(id))
      throw new Error(`${location} lists the same parameter more than once.`);
    entries.set(id, {
      name: resolved.name,
      location: resolved.in,
      required: resolved.required === true || resolved.in === "path",
    });
  }
  return { entries, hasUnresolvedReference };
}

function readBody(value, document) {
  if (value === undefined) return false;
  const resolved = dereference(document, value);
  return isRecord(resolved) ? resolved.required === true : undefined;
}

export function readContract(raw) {
  if (typeof raw !== "string" || !raw.trim())
    throw new Error("Paste an OpenAPI 3 JSON document.");
  if (raw.length > MAX_INPUT_LENGTH)
    throw new Error("This document exceeds the two-million-character limit.");
  let document;
  try {
    document = JSON.parse(raw);
  } catch {
    throw new Error("This is not valid JSON. Check the syntax and try again.");
  }
  if (
    !isRecord(document) ||
    typeof document.openapi !== "string" ||
    !/^3\.\d+\.\d+(?:[-+][\w.-]+)?$/.test(document.openapi)
  ) {
    throw new Error(
      "Expected an OpenAPI 3 document with an openapi version field.",
    );
  }
  if (!isRecord(document.paths)) throw new Error("Expected a paths object.");
  const operations = new Map();
  const skippedPaths = new Set();

  for (const [path, definition] of Object.entries(document.paths)) {
    if (path.startsWith("x-")) continue;
    if (!path.startsWith("/") || !isRecord(definition))
      throw new Error(
        "Path definitions must be objects with names starting with /.",
      );
    if (Object.hasOwn(definition, "$ref")) {
      skippedPaths.add(path);
      continue;
    }
    const shared = readParameters(definition.parameters, document, path);
    for (const [method, operation] of Object.entries(definition)) {
      if (!METHODS.has(method)) continue;
      const key = `${method.toUpperCase()} ${path}`;
      if (!isRecord(operation))
        throw new Error(`${key} must describe an operation object.`);
      const own = readParameters(operation.parameters, document, key);
      if (operation.responses !== undefined && !isRecord(operation.responses)) {
        throw new Error(`${key} responses must be an object.`);
      }
      operations.set(key, {
        key,
        path,
        method: method.toUpperCase(),
        parameters: new Map([...shared.entries, ...own.entries]),
        hasUnresolvedReference:
          shared.hasUnresolvedReference || own.hasUnresolvedReference,
        requiredBody: readBody(operation.requestBody, document),
        responses: new Set(
          isRecord(operation.responses)
            ? Object.keys(operation.responses).filter((status) =>
                /^(?:[1-5](?:[0-9]{2}|XX)|default)$/.test(status),
              )
            : [],
        ),
      });
    }
  }

  return {
    title:
      isRecord(document.info) && typeof document.info.title === "string"
        ? document.info.title.slice(0, 100)
        : "Untitled API",
    version:
      isRecord(document.info) && typeof document.info.version === "string"
        ? document.info.version.slice(0, 32)
        : document.openapi,
    operations,
    skippedPaths,
  };
}

export function compareContracts(baseline, proposed) {
  const changes = [];
  const add = (severity, operation, title, reason) => {
    changes.push({
      severity,
      method: operation.method,
      path: operation.path,
      title,
      reason,
    });
  };

  const skipped = new Set([...baseline.skippedPaths, ...proposed.skippedPaths]);
  for (const path of skipped) {
    add(
      "review",
      { method: "", path },
      "Referenced path skipped",
      "Path-item references require manual review. Operations at this path were excluded from comparison.",
    );
  }

  for (const [key, before] of baseline.operations) {
    if (skipped.has(before.path)) continue;
    const after = proposed.operations.get(key);

    if (!after) {
      add(
        "breaking",
        before,
        "Operation removed",
        "Clients calling this method and path lose the documented endpoint.",
      );
      continue;
    }

    if (before.hasUnresolvedReference || after.hasUnresolvedReference) {
      add(
        "review",
        after,
        "Parameter reference could not be resolved",
        "Parameter comparison for this operation was skipped. External references and broken local references are unresolved.",
      );
    } else {
      for (const [id, parameter] of after.parameters) {
        const previous = before.parameters.get(id);
        const label = `${parameter.location} parameter “${parameter.name}”`;
        if (parameter.required && !previous?.required) {
          add(
            "breaking",
            after,
            previous ? `Required ${label}` : `Added required ${label}`,
            "Clients that omit this parameter may have their requests rejected.",
          );
        } else if (!previous) {
          add(
            "addition",
            after,
            `Added optional ${label}`,
            "Clients can start sending this parameter without changing existing requests.",
          );
        } else if (previous.required && !parameter.required) {
          add(
            "review",
            after,
            `Made ${label} optional`,
            "Clients can omit this parameter. Review how the service handles the new default.",
          );
        }
      }

      for (const [id, parameter] of before.parameters) {
        if (!after.parameters.has(id)) {
          add(
            "review",
            after,
            `Removed ${parameter.location} parameter “${parameter.name}”`,
            "Clients may rely on this parameter to filter, route, or shape the response.",
          );
        }
      }
    }

    if (before.requiredBody === undefined || after.requiredBody === undefined) {
      add(
        "review",
        after,
        "Request body could not be compared",
        "One side has an unresolved or unsupported request-body definition.",
      );
    } else if (!before.requiredBody && after.requiredBody) {
      add(
        "breaking",
        after,
        "Request body became required",
        "Clients sending a request without a body may have it rejected.",
      );
    } else if (before.requiredBody && !after.requiredBody) {
      add(
        "review",
        after,
        "Request body is no longer required",
        "Review how the service handles requests that omit a body.",
      );
    }

    for (const status of before.responses) {
      if (!after.responses.has(status)) {
        add(
          "review",
          after,
          `Removed response ${status}`,
          "Clients may use this status code when interpreting the response.",
        );
      }
    }
    for (const status of after.responses) {
      if (!before.responses.has(status)) {
        add(
          "review",
          after,
          `Added response ${status}`,
          "Check that consumers can handle the newly documented response.",
        );
      }
    }
  }

  for (const [key, operation] of proposed.operations) {
    if (!skipped.has(operation.path) && !baseline.operations.has(key)) {
      add(
        "addition",
        operation,
        "Operation added",
        "The proposed contract offers an additional method and path for clients.",
      );
    }
  }

  return changes;
}
