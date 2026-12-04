# RideMate — Carpooling App Prototype

A responsive carpooling web app built with **HTML, CSS and vanilla JavaScript**, designed to be edited and run in Visual Studio Code.

## Run in Visual Studio Code

1. Extract `RideMate-VSCode.zip`.
2. Open Visual Studio Code.
3. Select **File → Open Folder** and choose the `carpool_connect` folder.
4. Open `index.html`.
5. Right-click the file and choose **Open with Live Server** (recommended; install the *Live Server* extension if needed).
   - Alternatively, double-click `index.html` to open it in a browser.

## Implemented prototype features

- Responsive landing page and ride listings.
- Search rides by origin, destination, date and passenger count.
- Browser GPS permission request using the Geolocation API.
- Drivers can start and stop a ride's GPS tracking; booked passengers can view the latest location and open it in a map.
- Scheduled rides include departure dates and times, and booking/posting/trip updates appear in in-app notifications.
- Demo bookings offer cash, bank transfer or simulated card as preferred payment methods; no payment is processed.
- Driver and passenger ratings and comments can be submitted after a trip is marked complete.
- Demo account/profile stored in browser `localStorage`.
- Drivers can publish rides with date, time, seats, fare and vehicle details.
- Passengers can book seats; available-seat counts update.
- In-app notification panel.
- Booking data and ride listings persist in the same browser.

## Important: prototype vs production

This is a **front-end academic prototype**, not a production ride-hailing service. The browser's local storage is not a shared database, so rides posted in one browser/device are not automatically visible to other users. GPS tracking uses the driver's browser location while the app is open and the driver has granted permission. The latest coordinates can be viewed by ride participants in that browser and opened in a map; this demo does not securely transmit live locations to other devices. GPS does not convert coordinates into street addresses.

For a real multi-user deployment, add:
- Firebase Authentication or a secure authentication API.
- Firestore / PostgreSQL backend for shared rides and bookings.
- Live location updates using Firestore listeners or WebSockets.
- Google Maps Platform or Mapbox for geocoding, routes and maps.
- A payment provider such as Paystack or Flutterwave, using server-side verification.
- Push notifications (Firebase Cloud Messaging), server-side authorization, input validation and privacy controls.

Never store payment card details or authentication secrets in front-end JavaScript.
