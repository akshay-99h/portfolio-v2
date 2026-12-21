"use client";

import { CarFront, Check, Clock3 } from "lucide-react";
import { useReducer, useState } from "react";
import s from "./carpool.module.css";
import { available, initialRequests, rides, updateRequests } from "./rides";

export function CarpoolSample() {
  const [destination, filter] = useState("");
  const [driver, setDriver] = useState(false);
  const [requests, dispatch] = useReducer(updateRequests, initialRequests);
  const pending = requests.filter((r) => r.status === "pending");
  const own = requests.filter(
    (r) => r.rider === "You" && r.status === "pending",
  );
  const confirmed = requests.filter(
    (r) => r.rider === "You" && r.status === "approved",
  );
  const matches = rides.filter((ride) =>
    driver
      ? requests.some((r) => r.ride === ride.id)
      : !destination || ride.destination === destination,
  );
  return (
    <section className={s.board} aria-labelledby="rides-heading">
      <header>
        <h2 id="rides-heading">
          <CarFront aria-hidden /> Carpool PG2
        </h2>
        <div className={s.switcher}>
          <button
            type="button"
            aria-pressed={!driver}
            onClick={() => setDriver(false)}
          >
            Rider
          </button>
          <button
            type="button"
            aria-pressed={driver}
            onClick={() => setDriver(true)}
          >
            Driver ({pending.length})
          </button>
        </div>
      </header>
      {driver ? (
        <output>
          {pending.length
            ? `${pending.length} pending ${pending.length === 1 ? "request" : "requests"}`
            : "All requests reviewed"}
          . Only approved passengers take a seat.
        </output>
      ) : (
        <div className={s.row}>
          <label>
            Leaving PG2
            <select
              aria-label="Destination"
              value={destination}
              onChange={(e) => filter(e.target.value)}
            >
              <option value="">All destinations</option>
              {[...new Set(rides.map((r) => r.destination))].map((place) => (
                <option key={place}>{place}</option>
              ))}
            </select>
          </label>
          <output>
            {own.length} pending · {confirmed.length} confirmed
          </output>
        </div>
      )}
      <ul>
        {matches.map((ride) => {
          const seats = available(ride, requests);
          const list = requests.filter((r) => r.ride === ride.id);
          const mine = list.find((r) => r.rider === "You")?.status;
          const booked = mine === "approved" || mine === "pending";
          return (
            <li key={ride.id}>
              <div className={s.row}>
                <div className={s.trip}>
                  <time>{ride.time}</time>
                  <div>
                    <h3>{ride.destination}</h3>
                    <p>
                      {ride.driver} ·{" "}
                      {seats
                        ? `${seats} open ${seats === 1 ? "seat" : "seats"}`
                        : "Full"}
                    </p>
                  </div>
                </div>
                {!driver && (
                  <div className={s.buttons}>
                    {mine && (
                      <span>
                        {mine === "approved" ? (
                          <>
                            <Check size={16} aria-hidden />
                            Confirmed
                          </>
                        ) : mine === "declined" ? (
                          "Declined"
                        ) : (
                          <>
                            <Clock3 size={15} aria-hidden />
                            {seats ? "Pending" : "Waitlisted"}
                          </>
                        )}
                      </span>
                    )}
                    <button
                      type="button"
                      className={booked ? undefined : s.primary}
                      disabled={!booked && !seats}
                      onClick={() =>
                        dispatch({
                          kind: booked ? "cancel" : "request",
                          rider: "You",
                          ride: ride.id,
                        })
                      }
                    >
                      {mine === "approved"
                        ? "Release seat"
                        : mine === "pending"
                          ? "Cancel request"
                          : !seats
                            ? "No seats left"
                            : mine === "declined"
                              ? "Request again"
                              : "Request seat"}
                    </button>
                  </div>
                )}
              </div>
              {driver &&
                list.map(({ rider, status }) => (
                  <div key={rider} className={s.request}>
                    <strong>
                      {rider === "You" ? "You (sample rider)" : rider}
                    </strong>
                    {status === "pending" ? (
                      <div className={s.buttons}>
                        <button
                          type="button"
                          onClick={() =>
                            dispatch({ kind: "decline", rider, ride: ride.id })
                          }
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          className={s.primary}
                          disabled={!seats}
                          onClick={() =>
                            dispatch({ kind: "approve", rider, ride: ride.id })
                          }
                        >
                          {seats ? "Approve" : "Waitlisted"}
                        </button>
                      </div>
                    ) : (
                      <span>
                        {status === "approved" ? "Confirmed" : "Declined"}
                      </span>
                    )}
                  </div>
                ))}
            </li>
          );
        })}
      </ul>
      {driver || own.length > 0 ? (
        <button
          type="button"
          className={s.next}
          onClick={() => {
            filter("");
            setDriver(!driver);
          }}
        >
          {driver ? "See my rides" : "Review as driver"} →
        </button>
      ) : null}
    </section>
  );
}
