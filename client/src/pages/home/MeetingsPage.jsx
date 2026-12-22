import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { submitWebsiteInquiry } from "../../services/api.js";
import "./styles/MeetingsPage.css";

const rooms = [
  {
    name: "Quezon Room",
    image: "/meeting/quezon.jpg",
    description:
      "A destination for intimate meetings and private celebrations with customizable features.",
    size: "138 sqm",
    capacity: "30 to 79 persons",
  },
  {
    name: "Frisco 1",
    image: "/meeting/Frisco_1a.jpg",
    description: "Fit for small groups who want to enjoy privacy.",
    size: "33 sqm",
    capacity: "12 persons",
  },
  {
    name: "Frisco 2",
    image: "/meeting/Frisco_2a.jpg",
    description:
      "A destination for intimate meetings and private celebrations with customizable features.",
    size: "29 sqm",
    capacity: "12 persons",
  },
  {
    name: "Juico Room",
    image: "/meeting/Juico Room_a.jpg",
    description:
      "Inspired by Las Casas Bataan’s iconic Hotel de Oriente and showcasing local artisanship.",
    size: "62 sqm",
    capacity: "30 persons",
  },
  {
    name: "Private Dining Room",
    image: "/meeting/PrivateDiningA.jpg",
    description: "An ideal venue for private or corporate events.",
    size: "44 sqm",
    capacity: "12 persons",
  },
];
const blankProposal = {
  companyName: "",
  contactPerson: "",
  email: "",
  contactNumber: "",
  eventDate: "",
  eventTime: "",
  paxNum: "",
  otherReq: "",
};

function MeetingsPage() {
  const [searchParams] = useSearchParams();
  const eventType = searchParams.get("type");

  const pageTitle =
    eventType === "corporate"
      ? "Corporate Events"
      : eventType === "government"
        ? "Government Events"
        : "Meetings & Conferences";
  // This state holds the organization and event requirements needed for a proposal request.
  const [proposal, setProposal] = useState(blankProposal);
  // This state prevents sending duplicate proposal requests while the API is processing one.
  const [isSubmitting, setIsSubmitting] = useState(false);
  // This state shows a safe result message once the proposal request completes.
  const [message, setMessage] = useState("");
  function updateProposal(event) {
    const { name, value } = event.target;
    setProposal((current) => ({ ...current, [name]: value }));
  }
  async function sendProposal(event) {
    event.preventDefault(); if (isSubmitting) return;
    setMessage("");
    setIsSubmitting(true);
    try {
      const result = await submitWebsiteInquiry('meetings', proposal);
      setMessage(`Thank you! Your inquiry has been received. Our team will contact you. Reference: ${result.reference_number}`);
      setProposal(blankProposal);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }
  return (
    <article className="meetings-page">
      <Helmet>
        <title>{pageTitle} | Las Casas QC</title>
        <meta
          name="description"
          content="Plan meetings and conferences in versatile heritage-inspired venues at Las Casas Quezon City."
        />
        <meta
          property="og:title"
          content="Meetings & Conferences | Las Casas QC"
        />
        <meta
          property="og:description"
          content="Plan meetings in versatile Las Casas Quezon City venues."
        />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
      </Helmet>
      <header className="meetings-intro">
        <p className="eyebrow">Meet with purpose</p>
        <h1>{pageTitle}</h1>
        <p>
          Choose from versatile venues with meeting essentials such as
          amenities, lights and sounds, catering amenities, and an LCD
          projector.
        </p>

<a className="lcqc-event-hero-action" href="#proposal-heading">Request a Proposal</a>
</header>
      <section className="meeting-room-list" aria-label="Meeting rooms">
        {rooms.map((room) => (
          <article className="meeting-room-card" key={room.name}>
            <img
              src={room.image}
              alt={room.name}
              width="1200"
              height="800"
              loading="lazy"
            />
            <div>
              <h2>{room.name}</h2>
              <p>{room.description}</p>
              <table>
                <caption>{room.name} capacity details</caption>
                <thead>
                  <tr>
                    <th scope="col">Size</th>
                    <th scope="col">Capacity</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>{room.size}</td>
                    <td>{room.capacity}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </article>
        ))}
      </section>
      <section className="proposal-section" aria-labelledby="proposal-heading">
        <div>
          <p className="eyebrow">Plan your event</p>
          <h2 id="proposal-heading">Proposal request</h2>
          <p>Tell the team about your organization and event requirements.</p>
          <p>
            <strong>Corporate &amp; Government inquiries:</strong>
          </p>
          <p>
            <span>+63 910 485 0380</span>
          </p>
          <p>
            <span>+63 926 676 7516</span>
          </p>
          <p>
            <span>+63 945 827 1933</span>
          </p>
        </div>
        <form onSubmit={sendProposal}>
          <label>
            Company or organization name
            <input
              name="companyName"
              value={proposal.companyName}
              onChange={updateProposal}
              maxLength="150"
              required
              autoComplete="organization"
            />
          </label>
          <label>
            Contact person
            <input
              name="contactPerson"
              value={proposal.contactPerson}
              onChange={updateProposal}
              maxLength="100"
              required
              autoComplete="name"
            />
          </label>
          <label>
            Email
            <input
              name="email"
              type="email"
              value={proposal.email}
              onChange={updateProposal}
              required
              autoComplete="email"
            />
          </label>
          <label>
            Contact number
            <input
              name="contactNumber"
              type="tel"
              value={proposal.contactNumber}
              onChange={updateProposal}
              pattern="[+0-9][0-9 \(\)\-]{6,24}"
              required
              autoComplete="tel"
            />
          </label>
          <label>
            Event date
            <input
              name="eventDate"
              type="date"
              value={proposal.eventDate}
              onChange={updateProposal}
              required
            />
          </label>
          <label>
            Event time
            <input
              name="eventTime"
              type="time"
              value={proposal.eventTime}
              onChange={updateProposal}
              required
            />
          </label>
          <label>
            Number of guests
            <input
              name="paxNum"
              type="number"
              value={proposal.paxNum}
              onChange={updateProposal}
              min="1"
              max="10000"
              required
            />
          </label>
          <label className="wide-field">
            Other requirements
            <textarea
              name="otherReq"
              value={proposal.otherReq}
              onChange={updateProposal}
              maxLength="2000"
              required
            />
          </label>
          {message && (
            <p className="form-status" role="status">
              {message}
            </p>
          )}
          <button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Sending request..." : "Send proposal request"}
          </button>
        </form>
      </section>
      {/* TODO(verify against live site): confirm room availability, capacities, package inclusions, configured recipient, and reCAPTCHA enforcement. */}
    </article>
  );
}

export default MeetingsPage;
