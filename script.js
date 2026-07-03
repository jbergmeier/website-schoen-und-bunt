const yearElement = document.getElementById("year");
if (yearElement) yearElement.textContent = new Date().getFullYear();

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
      }
    });
  },
  { threshold: 0.18 }
);

document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));

const DEFAULT_REVIEW = {
  text: "Live-Bewertungen werden nach dem Eintragen des Google API Keys geladen.",
  author: "Google",
};

function sanitizeText(value) {
  return String(value || "").replace(/\s+/g, " ").trim();
}

function renderReviews(reviews) {
  const slider = document.getElementById("reviewSlider");
  if (!slider) return;

  const validReviews = reviews
    .filter((review) => Number(review.rating) >= 5)
    .map((review) => ({
      text: sanitizeText(review.text),
      author: sanitizeText(review.author_name || "Google"),
    }))
    .filter((review) => review.text.length > 0);

  const data = validReviews.length ? validReviews : [DEFAULT_REVIEW];
  slider.innerHTML = data
    .map(
      (review, index) => `
        <article class="review-card ${index === 0 ? "active" : ""}">
          <div class="review-stars">★★★★★</div>
          <p>${review.text}</p>
          <small>${review.author}</small>
        </article>
      `
    )
    .join("");

  if (data.length < 2) return;

  let currentIndex = 0;
  const cards = [...slider.querySelectorAll(".review-card")];
  setInterval(() => {
    cards[currentIndex].classList.remove("active");
    currentIndex = (currentIndex + 1) % cards.length;
    cards[currentIndex].classList.add("active");
  }, 4500);
}

function updateMeta(rating, count) {
  const ratingElement = document.getElementById("googleRating");
  const countElement = document.getElementById("googleReviewCount");
  if (ratingElement && rating) ratingElement.textContent = String(rating).replace(".", ",");
  if (countElement && typeof count === "number") {
    countElement.textContent = `${count} Google Rezensionen`;
  }
}

function initGoogleReviews() {
  const config = window.SB_GOOGLE_CONFIG || {};
  const { apiKey, placeId, placeQuery } = config;
  if (!apiKey || (!placeId && !placeQuery)) {
    renderReviews([DEFAULT_REVIEW]);
    return;
  }

  window.__initGooglePlaces = () => {
    const helper = document.createElement("div");
    const map = new google.maps.Map(helper, { center: { lat: 51.6739, lng: 7.815 }, zoom: 15 });
    const service = new google.maps.places.PlacesService(map);

    const loadPlaceDetails = (resolvedPlaceId) => {
      service.getDetails(
        {
          placeId: resolvedPlaceId,
          fields: ["rating", "user_ratings_total", "reviews"],
          reviewsSort: "newest",
        },
        (place, detailStatus) => {
          if (detailStatus !== google.maps.places.PlacesServiceStatus.OK || !place) {
            renderReviews([DEFAULT_REVIEW]);
            return;
          }

          updateMeta(place.rating, place.user_ratings_total);
          renderReviews(place.reviews || []);
        }
      );
    };

    if (placeId) {
      loadPlaceDetails(placeId);
      return;
    }

    service.findPlaceFromQuery(
      {
        query: placeQuery,
        fields: ["place_id"],
      },
      (results, status) => {
        if (status !== google.maps.places.PlacesServiceStatus.OK || !results?.[0]?.place_id) {
          renderReviews([DEFAULT_REVIEW]);
          return;
        }

        loadPlaceDetails(results[0].place_id);
      }
    );
  };

  const script = document.createElement("script");
  script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(apiKey)}&libraries=places&callback=__initGooglePlaces`;
  script.async = true;
  script.defer = true;
  document.head.appendChild(script);
}

function initGoogleAnalytics() {
  const config = window.SB_GOOGLE_CONFIG || {};
  const { analyticsId } = config;
  if (!analyticsId || window.__sbAnalyticsInitialized) return;
  window.__sbAnalyticsInitialized = true;

  window.dataLayer = window.dataLayer || [];
  function gtag() {
    window.dataLayer.push(arguments);
  }
  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", analyticsId, { anonymize_ip: true });

  const script = document.createElement("script");
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(analyticsId)}`;
  script.async = true;
  document.head.appendChild(script);
}

const SB_CONSENT_KEY = "sb_cookie_consent";

function sbHideCookieBanner() {
  document.body.classList.remove("cookie-banner-open");
  const banner = document.getElementById("cookie-banner");
  if (banner) banner.hidden = true;
}

function sbShowCookieBanner() {
  document.body.classList.add("cookie-banner-open");
  const banner = document.getElementById("cookie-banner");
  if (banner) banner.hidden = false;
}

function sbActivateThirdParty() {
  const notice = document.getElementById("google-consent-notice");
  const ui = document.getElementById("google-reviews-ui");
  const ext = document.getElementById("google-reviews-external-link");
  if (notice) notice.hidden = true;
  if (ui) ui.hidden = false;
  if (ext) ext.hidden = false;

  const iframe = document.getElementById("insta-iframe");
  const instaPh = document.getElementById("insta-placeholder");
  const instaNote = document.getElementById("insta-embed-note");
  if (iframe?.dataset.src) {
    iframe.removeAttribute("hidden");
    iframe.src = iframe.dataset.src;
  }
  if (instaPh) instaPh.hidden = true;
  if (instaNote) instaNote.hidden = false;

  initGoogleReviews();
  initGoogleAnalytics();
}

function sbInitCookieConsent() {
  const stored = localStorage.getItem(SB_CONSENT_KEY);
  if (stored === "accepted") {
    sbActivateThirdParty();
    return;
  }
  if (stored === "rejected") {
    return;
  }

  sbShowCookieBanner();

  document.getElementById("cookie-accept")?.addEventListener("click", () => {
    localStorage.setItem(SB_CONSENT_KEY, "accepted");
    sbHideCookieBanner();
    sbActivateThirdParty();
  });

  document.getElementById("cookie-decline")?.addEventListener("click", () => {
    localStorage.setItem(SB_CONSENT_KEY, "rejected");
    sbHideCookieBanner();
  });
}

sbInitCookieConsent();
