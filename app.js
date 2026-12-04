const $ = (selector) => document.querySelector(selector);
const KEY = "ridemate_data_v1";
const today = new Date().toISOString().slice(0, 10);
$("#dateSearch").min = today;

const starterRides = [
  { id: "r1", from: "Abuja", to: "Keffi", date: today, time: "4:30 PM", seats: 3, price: 2500, driver: "Amaka O.", rating: 4.9, car: "Toyota Corolla", note: "Pickup at Area 1" },
  { id: "r2", from: "Gwarinpa", to: "Central Area", date: today, time: "5:15 PM", seats: 2, price: 1800, driver: "David M.", rating: 4.8, car: "Honda Civic", note: "Air-conditioned" },
  { id: "r3", from: "Abuja", to: "Lugbe", date: today, time: "6:00 PM", seats: 1, price: 1200, driver: "Zainab A.", rating: 5, car: "Hyundai Elantra", note: "Near the airport road" }
];

function loadData() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY));
    if (!stored) return { rides: starterRides, bookings: [], notifications: [], user: null };
    return {
      rides: Array.isArray(stored.rides) ? stored.rides : starterRides,
      bookings: Array.isArray(stored.bookings) ? stored.bookings : [],
      notifications: Array.isArray(stored.notifications) ? stored.notifications : [],
      user: stored.user || null
    };
  } catch {
    return { rides: starterRides, bookings: [], notifications: [], user: null };
  }
}

const data = loadData();
let currentUser = data.user;
let rides = data.rides;
let bookings = data.bookings;
let notifications = data.notifications;
let locationWatchId = null;
let locationRideId = null;

function save() {
  localStorage.setItem(KEY, JSON.stringify({ rides, bookings, notifications, user: currentUser }));
}

function toast(message) {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("show");
  setTimeout(() => element.classList.remove("show"), 2600);
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[character]));
}

function initials(name) {
  return name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function isBooked(ride) {
  return bookings.some((booking) => booking.rideId === ride.id && booking.passenger === currentUser?.name);
}

function rideRating(ride) {
  const reviews = Array.isArray(ride.reviews) ? ride.reviews : [];
  const driverReviews = reviews.filter((review) => review.target === ride.driver);
  if (!driverReviews.length) return Number(ride.rating || 5).toFixed(1);
  const average = driverReviews.reduce((sum, review) => sum + Number(review.rating), 0) / driverReviews.length;
  return average.toFixed(1);
}

function renderRides(list = rides) {
  $("#rideList").innerHTML = list.map((ride) => {
    const owner = currentUser?.name === ride.driver;
    const passenger = isBooked(ride);
    const rideCompleted = ride.status === "completed";
    const canTrack = owner || passenger;
    const canReview = rideCompleted && (owner || passenger);
    const canBook = (ride.status === "scheduled" || !ride.status) && !owner && !passenger;
    return `<article class="ride-card">
      <div class="ride-top"><span class="ride-date">${escapeHTML(ride.date)} · ${escapeHTML(ride.time)}</span><span class="seats-tag">${rideCompleted ? "Completed" : `${ride.seats} seat${ride.seats === 1 ? "" : "s"} left`}</span></div>
      <div class="route"><div class="route-points"><i></i><b></b><i></i></div><div class="route-names"><strong>${escapeHTML(ride.from)}</strong><small>${escapeHTML(ride.note || "Pickup details shared after booking")}</small><strong>${escapeHTML(ride.to)}</strong><small>${escapeHTML(ride.car || "Vehicle details available")}</small></div></div>
      <div class="ride-bottom"><div class="driver"><span class="driver-avatar">${escapeHTML(initials(ride.driver))}</span><div><b>${escapeHTML(ride.driver)}</b><small>★ ${rideRating(ride)} · Driver</small></div></div><div class="price">₦${Number(ride.price).toLocaleString("en-NG")}<small>per passenger</small></div></div>
      ${(ride.reviews || []).map((review) => `<div class="ride-review"><b>${escapeHTML(review.author)} rated ${escapeHTML(review.target)} · ${"★".repeat(Number(review.rating))}</b>${review.comment ? `<small>${escapeHTML(review.comment)}</small>` : ""}</div>`).join("")}
      ${canBook ? `<button class="btn btn-primary book-btn" data-book="${escapeHTML(ride.id)}" ${ride.seats < 1 ? "disabled" : ""}>Book this ride →</button>` : ""}
      ${canTrack ? `<button class="btn btn-outline ride-action" data-track="${escapeHTML(ride.id)}">${owner && ride.status === "in_progress" ? ride.tracking === false ? "Resume location sharing" : "Stop location sharing" : owner && !rideCompleted ? "Start trip & share location" : "Track this ride"} →</button>` : ""}
      ${owner && ride.status === "in_progress" ? `<button class="btn btn-outline ride-action" data-complete="${escapeHTML(ride.id)}">Complete trip</button>` : ""}
      ${canReview ? `<button class="btn btn-outline ride-action" data-review="${escapeHTML(ride.id)}">${owner ? "Review passengers" : "Rate your driver"} →</button>` : ""}
    </article>`;
  }).join("");
  $("#emptyState").classList.toggle("hidden", list.length > 0);
}

function openModal(html) {
  $("#modalContent").innerHTML = html;
  $("#modalBackdrop").classList.remove("hidden");
}

function closeModal() {
  $("#modalBackdrop").classList.add("hidden");
}

$("#modalClose").onclick = closeModal;
$("#modalBackdrop").addEventListener("click", (event) => {
  if (event.target.id === "modalBackdrop") closeModal();
});

function authModal() {
  openModal(`<h2>Welcome to RideMate</h2><p>Sign in or create a demo account to book and post rides.</p><form id="authForm" class="form-grid"><label class="full">Your name<input name="name" placeholder="e.g. Alex Johnson" required value="${escapeHTML(currentUser?.name || "")}"></label><label class="full">Email address<input name="email" type="email" placeholder="you@example.com" required value="${escapeHTML(currentUser?.email || "")}"></label><button class="btn btn-primary full">Continue →</button></form><p class="modal-note">Demo authentication only. This prototype stores your profile in this browser; it does not verify identity or use a real server.</p>`);
  $("#authForm").onsubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const nextUser = { name: form.get("name").trim(), email: form.get("email").trim() };
    if (currentUser && currentUser.name !== nextUser.name) stopLocationWatch();
    currentUser = nextUser;
    save();
    updateUser();
    closeModal();
    renderRides();
    const activeRide = rides.find((ride) => ride.driver === currentUser.name && ride.status === "in_progress");
    if (activeRide) startLocationWatch(activeRide);
    toast(`Welcome, ${currentUser.name}!`);
  };
}

function updateUser() {
  $("#authBtn").textContent = currentUser ? "Account" : "Sign in";
  $("#profileBtn").textContent = currentUser ? initials(currentUser.name) : "G";
  $("#notificationCount").textContent = notifications.length;
}

function addNotification(text) {
  notifications.push({ text, when: new Date().toLocaleString() });
}

function stopLocationWatch() {
  if (locationWatchId !== null && navigator.geolocation) {
    navigator.geolocation.clearWatch(locationWatchId);
  }
  locationWatchId = null;
  if (locationRideId !== null) {
    const trackedRide = rides.find((ride) => ride.id === locationRideId);
    if (trackedRide) trackedRide.tracking = false;
    locationRideId = null;
  }
}

$("#authBtn").onclick = authModal;
$("#profileBtn").onclick = () => currentUser
  ? openModal(`<h2>Your profile</h2><p><b>${escapeHTML(currentUser.name)}</b><br>${escapeHTML(currentUser.email)}</p><button class="btn btn-outline" id="logoutBtn">Sign out</button>`)
  : authModal();

$("#notificationBtn").onclick = () => {
  openModal(`<h2>Notifications</h2><p>Your latest RideMate updates.</p>${notifications.length ? notifications.slice().reverse().map((notification) => `<div class="notification-item">${escapeHTML(notification.text)}<small>${escapeHTML(notification.when)}</small></div>`).join("") : "<p>No notifications yet. Booking or posting a ride will create an update here.</p>"}`);
  notifications = [];
  save();
  updateUser();
};

document.addEventListener("click", (event) => {
  if (event.target.id === "logoutBtn") {
    stopLocationWatch();
    currentUser = null;
    save();
    updateUser();
    renderRides();
    closeModal();
    toast("You have signed out.");
  }
});

$("#gpsBtn").onclick = () => {
  if (!navigator.geolocation) {
    toast("Geolocation is not supported by this browser.");
    return;
  }
  $("#gpsBtn").textContent = "…";
  navigator.geolocation.getCurrentPosition((position) => {
    $("#fromSearch").value = `${position.coords.latitude.toFixed(4)}, ${position.coords.longitude.toFixed(4)}`;
    $("#gpsBtn").textContent = "◎";
    toast("Location coordinates added. Enter a recognizable pickup name if needed.");
  }, (error) => {
    $("#gpsBtn").textContent = "◎";
    toast(error.code === 1 ? "Location permission was denied." : "Could not retrieve your location.");
  }, { enableHighAccuracy: true, timeout: 10000 });
};

$("#searchForm").onsubmit = (event) => {
  event.preventDefault();
  const from = $("#fromSearch").value.trim().toLowerCase();
  const to = $("#toSearch").value.trim().toLowerCase();
  const date = $("#dateSearch").value;
  const seats = Number($("#seatsSearch").value);
  const found = rides.filter((ride) => ride.from.toLowerCase().includes(from) && ride.to.toLowerCase().includes(to) && (!date || ride.date === date) && ride.seats >= seats && (ride.status === "scheduled" || !ride.status));
  renderRides(found);
  $("#searchMessage").textContent = `${found.length} matching ride${found.length === 1 ? "" : "s"} found.`;
};

$("#clearSearch").onclick = () => {
  $("#searchForm").reset();
  renderRides(rides.filter((ride) => ride.status !== "completed"));
  $("#searchMessage").textContent = "Showing all available rides.";
};

$("#postRideBtn").onclick = () => {
  if (!currentUser) {
    authModal();
    toast("Sign in before posting a ride.");
    return;
  }
  openModal(`<h2>Post a ride</h2><p>Schedule your journey and tell passengers about it.</p><form id="rideForm" class="form-grid"><label>Leaving from<input name="from" placeholder="e.g. Abuja" required></label><label>Going to<input name="to" placeholder="e.g. Keffi" required></label><label>Departure date<input name="date" type="date" min="${today}" value="${today}" required></label><label>Departure time<input name="time" type="time" required></label><label>Available seats<select name="seats"><option>1</option><option>2</option><option>3</option><option>4</option></select></label><label>Price per passenger (₦)<input name="price" type="number" min="0" step="100" placeholder="2500" required></label><label class="full">Vehicle<input name="car" placeholder="e.g. Toyota Corolla"></label><label class="full">Pickup note<input name="note" placeholder="e.g. Near Area 1 roundabout"></label><button class="btn btn-primary full">Publish scheduled ride →</button></form>`);
  $("#rideForm").onsubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const ride = {
      id: `r${Date.now()}`, from: form.get("from").trim(), to: form.get("to").trim(),
      date: form.get("date"), time: form.get("time"), seats: Number(form.get("seats")),
      price: Number(form.get("price")), driver: currentUser.name, rating: 5,
      car: form.get("car"), note: form.get("note"), status: "scheduled", reviews: []
    };
    rides.unshift(ride);
    addNotification(`Your ride from ${ride.from} to ${ride.to} has been scheduled and published.`);
    save();
    renderRides();
    updateUser();
    closeModal();
    toast("Your scheduled ride is now listed.");
  };
};

function bookingModal(ride) {
  openModal(`<h2>Confirm your booking</h2><p>Review the ride details and choose how you plan to pay.</p><div class="notification-item"><b>${escapeHTML(ride.from)} → ${escapeHTML(ride.to)}</b><small>${escapeHTML(ride.date)} at ${escapeHTML(ride.time)} · Driver: ${escapeHTML(ride.driver)}</small></div><div class="notification-item">Amount due: <b>₦${Number(ride.price).toLocaleString("en-NG")}</b></div><form id="bookingForm" class="form-grid"><label class="full">Payment option<select name="payment" required><option value="Cash">Cash to driver</option><option value="Bank transfer">Bank transfer</option><option value="Card (demo)">Card (demo)</option></select></label><button class="btn btn-primary full">Confirm demo booking →</button></form><p class="modal-note">Payment is simulated. Choose a preferred method; no money will be charged and no card details are collected.</p>`);
  $("#bookingForm").onsubmit = (event) => {
    event.preventDefault();
    if (ride.seats < 1) {
      closeModal();
      toast("Sorry, this ride is fully booked.");
      return;
    }
    if ((ride.status !== "scheduled" && ride.status) || isBooked(ride)) {
      closeModal();
      toast("This ride is no longer available to you.");
      return;
    }
    const payment = new FormData(event.target).get("payment");
    ride.seats--;
    bookings.push({ id: `b${Date.now()}`, rideId: ride.id, passenger: currentUser.name, status: "Booked", payment });
    addNotification(`Your seat for ${ride.from} to ${ride.to} is booked. Preferred payment: ${payment}.`);
    addNotification(`A passenger booked a seat on your ride from ${ride.from} to ${ride.to}.`);
    save();
    renderRides();
    updateUser();
    openModal(`<h2>Booking confirmed ✓</h2><p>Your demo booking has been saved.</p><p><b>${escapeHTML(ride.from)} → ${escapeHTML(ride.to)}</b><br>${escapeHTML(ride.date)} · ${escapeHTML(ride.time)}<br>Driver: ${escapeHTML(ride.driver)}<br>Payment: ${escapeHTML(payment)}</p><p class="modal-note">In production, payments and booking receipts must be handled by a secure backend and payment provider.</p><button class="btn btn-primary" id="doneBtn">Done</button>`);
    $("#doneBtn").onclick = closeModal;
  };
}

function trackRide(ride) {
  const owner = currentUser?.name === ride.driver;
  if (!owner && !isBooked(ride)) {
    toast("Only this ride's driver and booked passengers can view its tracking.");
    return;
  }
  if (owner && ride.status === "in_progress") {
    if (ride.tracking === false) {
      ride.tracking = true;
      startLocationWatch(ride);
      addNotification(`Live location sharing resumed for your ride from ${ride.from} to ${ride.to}.`);
    } else {
      stopLocationWatch();
      addNotification(`Live location sharing paused for your ride from ${ride.from} to ${ride.to}.`);
    }
    save();
    renderRides();
  } else if (owner && ride.status !== "completed") {
    ride.status = "in_progress";
    ride.tracking = true;
    addNotification(`Live location sharing started for your ride from ${ride.from} to ${ride.to}.`);
    save();
    startLocationWatch(ride);
    renderRides();
  }
  renderTracking(ride.id);
}

function renderTracking(rideId) {
  const ride = rides.find((item) => item.id === rideId);
  if (!ride) return;
  const location = ride.location;
  const mapUrl = location ? `https://maps.google.com/?q=${location.latitude},${location.longitude}` : "";
  openModal(`<h2>Live ride tracking</h2><p><b>${escapeHTML(ride.from)} → ${escapeHTML(ride.to)}</b><br>${escapeHTML(ride.date)} · ${escapeHTML(ride.time)}</p><div class="notification-item"><b>${ride.status === "completed" ? "Trip completed" : ride.status === "in_progress" ? "Trip in progress" : "Scheduled"}</b><small>${location ? `Last GPS update: ${escapeHTML(location.updatedAt)}` : "Waiting for the driver to share a GPS location."}</small></div>${location ? `<div class="tracking-coordinates">Latitude ${Number(location.latitude).toFixed(5)}<br>Longitude ${Number(location.longitude).toFixed(5)}</div><a class="btn btn-outline map-link" href="${mapUrl}" target="_blank" rel="noopener noreferrer">Open location in map ↗</a>` : ""}<p class="modal-note">GPS sharing requires the driver's permission and an open browser. This local demo does not transmit locations to other devices; use a secure backend for shared live tracking.</p>`);
}

function startLocationWatch(ride) {
  if (!navigator.geolocation) {
    ride.tracking = false;
    save();
    toast("Geolocation is not supported by this browser.");
    return;
  }
  stopLocationWatch();
  ride.tracking = true;
  locationRideId = ride.id;
  locationWatchId = navigator.geolocation.watchPosition((position) => {
    ride.location = {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      updatedAt: new Date().toLocaleString()
    };
    save();
    if (!$("#modalBackdrop").classList.contains("hidden") && $("#modalContent").textContent.includes("Live ride tracking")) {
      renderTracking(ride.id);
    }
  }, (error) => {
    if (error.code === 1) {
      stopLocationWatch();
      save();
      renderRides();
      toast("Location permission was denied; live tracking is unavailable.");
    } else {
      toast("Could not update the ride's GPS location.");
    }
  }, { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 });
}

function completeRide(ride) {
  if (currentUser?.name !== ride.driver || ride.status !== "in_progress") {
    toast("Only the driver can complete an active trip.");
    return;
  }
  ride.status = "completed";
  stopLocationWatch();
  addNotification(`Your ride from ${ride.from} to ${ride.to} is complete. You can now review your passengers.`);
  bookings.filter((booking) => booking.rideId === ride.id).forEach((booking) => {
    addNotification(`Your ride from ${ride.from} to ${ride.to} is complete. Leave a review for your driver.`);
  });
  save();
  renderRides();
  toast("Trip completed. Reviews are now available.");
}

function reviewRide(ride) {
  const owner = currentUser?.name === ride.driver;
  if (ride.status !== "completed" || (!owner && !isBooked(ride))) {
    toast("Reviews are available to ride participants after a trip is complete.");
    return;
  }
  const targets = owner
    ? bookings.filter((booking) => booking.rideId === ride.id).map((booking) => booking.passenger)
    : [ride.driver];
  const existing = Array.isArray(ride.reviews) ? ride.reviews : [];
  const pending = [...new Set(targets)].filter((target) => !existing.some((review) => review.author === currentUser.name && review.target === target));
  if (!pending.length) {
    toast("You have already reviewed your ride companion.");
    return;
  }
  openModal(`<h2>Leave a review</h2><p>Share a rating for your ${owner ? "passenger" : "driver"}.</p><form id="reviewForm" class="form-grid"><label class="full">Reviewing<select name="target">${pending.map((target) => `<option value="${escapeHTML(target)}">${escapeHTML(target)}</option>`).join("")}</select></label><label class="full">Rating<select name="rating" required><option value="5">★★★★★ — Excellent</option><option value="4">★★★★ — Good</option><option value="3">★★★ — Okay</option><option value="2">★★ — Poor</option><option value="1">★ — Bad</option></select></label><label class="full">Comment<textarea name="comment" rows="3" maxlength="300" placeholder="How was your experience?"></textarea></label><button class="btn btn-primary full">Submit review →</button></form>`);
  $("#reviewForm").onsubmit = (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    ride.reviews = Array.isArray(ride.reviews) ? ride.reviews : [];
    ride.reviews.push({
      author: currentUser.name,
      target: form.get("target"),
      role: owner ? "driver" : "passenger",
      rating: Number(form.get("rating")),
      comment: form.get("comment").trim(),
      createdAt: new Date().toLocaleString()
    });
    addNotification(`Your review for ${form.get("target")} has been submitted.`);
    save();
    renderRides();
    updateUser();
    closeModal();
    toast("Thanks for sharing your review.");
  };
}

document.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const bookId = target.closest("[data-book]")?.getAttribute("data-book");
  const trackId = target.closest("[data-track]")?.getAttribute("data-track");
  const completeId = target.closest("[data-complete]")?.getAttribute("data-complete");
  const reviewId = target.closest("[data-review]")?.getAttribute("data-review");
  if (bookId) {
    const ride = rides.find((item) => item.id === bookId);
    if (!ride) return;
    if (ride.seats < 1) {
      toast("This ride is fully booked.");
      return;
    }
    if ((ride.status !== "scheduled" && ride.status) || isBooked(ride)) {
      toast("This ride is no longer available to you.");
      return;
    }
    if (!currentUser) {
      authModal();
      toast("Sign in before booking a seat.");
    } else if (ride.driver === currentUser.name) {
      toast("You cannot book your own ride.");
    } else {
      bookingModal(ride);
    }
  } else if (trackId) {
    const ride = rides.find((item) => item.id === trackId);
    if (ride) trackRide(ride);
  } else if (completeId) {
    const ride = rides.find((item) => item.id === completeId);
    if (ride) completeRide(ride);
  } else if (reviewId) {
    const ride = rides.find((item) => item.id === reviewId);
    if (ride) reviewRide(ride);
  }
});

window.addEventListener("storage", (event) => {
  if (event.key !== KEY || !event.newValue) return;
  const updated = JSON.parse(event.newValue);
  rides = Array.isArray(updated.rides) ? updated.rides : rides;
  bookings = Array.isArray(updated.bookings) ? updated.bookings : bookings;
  notifications = Array.isArray(updated.notifications) ? updated.notifications : notifications;
  renderRides();
  updateUser();
  if (!$("#modalBackdrop").classList.contains("hidden") && $("#modalContent").textContent.includes("Live ride tracking")) {
    const trackedRide = rides.find((ride) => ride.status === "in_progress" && (ride.driver === currentUser?.name || isBooked(ride)));
    if (trackedRide) renderTracking(trackedRide.id);
  }
});

updateUser();
renderRides();
if (currentUser) {
  const activeRide = rides.find((ride) => ride.driver === currentUser.name && ride.status === "in_progress");
  if (activeRide && activeRide.tracking !== false) startLocationWatch(activeRide);
}
