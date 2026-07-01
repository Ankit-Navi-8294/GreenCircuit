"use client";
import React, { useEffect, useRef, useState } from "react";
import mapboxgl, { Map, Popup } from "mapbox-gl";
import { FaCheckCircle, FaTimesCircle } from "react-icons/fa";
import "mapbox-gl/dist/mapbox-gl.css";
import getLocation from "../utils/getLocation";
import { calculateDistance } from "../utils/calculateLocation";
import MapboxGeocoder from "@mapbox/mapbox-gl-geocoder";
import "@mapbox/mapbox-gl-geocoder/dist/mapbox-gl-geocoder.css";
import Link from "next/link";
import { facility } from "../data/facility";

interface Facility {
  address: string;
  distance: number;
  name: string;
  capacity: number;
  lon: number;
  lat: number;
  contact: string;
  time: string;
  verified: boolean;
}

const FacilityMap: React.FC = () => {
  const [facilityData, setFacilityData] = useState<Facility[]>([]);
  const [clientLocation, setClientLocation] = useState<[number, number] | null>(
    null
  );
  const [selectedFacility, setSelectedFacility] = useState<number | null>(null);
  const cardContainerRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const mapRef = useRef<Map | null>(null);
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null);

  useEffect(() => {
    mapboxgl.accessToken =
      process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN || "";

    getLocation().then((coordinates) => {
      if (coordinates) {
        setClientLocation(coordinates.coordinates);
      } else {
        setClientLocation([75.7139, 19.7515]);
      }
    });
  }, []);

  const handleAllowLocationClick = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        () => {
          setTimeout(() => {
            window.location.reload();
          }, 3000);
        },
        (error) => {
          switch (error.code) {
            case error.PERMISSION_DENIED:
              console.error('User denied the request for location.');
              break;
            case error.POSITION_UNAVAILABLE:
              console.error('Location information is unavailable.');
              break;
            case error.TIMEOUT:
              console.error('The request to get user location timed out.');
              break;
            default:
              console.error('An unknown error occurred.');
              break;
          }
        }
      );
    } else {
      console.error('Geolocation is not supported by this browser.');
    }
  };
  

  useEffect(() => {
    if (clientLocation) {
      const sortedFacilities = facility
        .map((facility) => ({
          ...facility,
          distance: calculateDistance(
            clientLocation[1],
            clientLocation[0],
            facility.lat,
            facility.lon
          ),
        }))
        .sort((a, b) => a.distance - b.distance);

      setFacilityData(sortedFacilities);

      const map = new mapboxgl.Map({
        container: mapContainerRef.current!,
        style: "mapbox://styles/mapbox/streets-v11",
        center: clientLocation,
        zoom: 10,
      });

      mapRef.current = map;
      const geocoder = new MapboxGeocoder({
        accessToken: mapboxgl.accessToken,
        mapboxgl: mapboxgl,
      });

      map.addControl(geocoder);

      geocoder.on(
        "result",
        (event: { result: { geometry: any; place_name: any } }) => {
          const { geometry, place_name } = event.result;

          if (geometry && geometry.coordinates) {
            const center = geometry.coordinates;

            const selectedLocationMarker = new mapboxgl.Marker()
              .setLngLat(center)
              .addTo(map);

            const popup = new Popup().setHTML(
              `<h3 class="font-bold text-emerald-600 text-2xl">Selected Location</h3>
            <p>Address: ${place_name || "Address not available"}</p>`
            );

            selectedLocationMarker.setPopup(popup);

            // Find the nearest facility
            let nearestFacility = facility[0];
            let nearestDistance = calculateDistance(
              center[1],
              center[0],
              facility[0].lat,
              facility[0].lon
            );

            facility.forEach((facility) => {
              const distance = calculateDistance(
                center[1],
                center[0],
                facility.lat,
                facility.lon
              );

              if (distance < nearestDistance) {
                nearestFacility = facility;
                nearestDistance = distance;
              }
            });
            getDirections(center, [nearestFacility.lon, nearestFacility.lat]);
          }
        }
      );

      map.addControl(new mapboxgl.NavigationControl(), "bottom-right");

      const userMarker = new mapboxgl.Marker({ color: "#256dd9" })
        .setLngLat(clientLocation)
        .addTo(map);

      userMarkerRef.current = userMarker;

      sortedFacilities.forEach((facility, index) => {
        const popup = new Popup().setHTML(
          `<div class="p-2">
             <h3 class="font-bold text-emerald-700 text-xl mb-1">${facility.name}</h3>
             <p class="text-sm text-gray-500 mb-1"><span class="font-semibold text-gray-700">Capacity:</span> ${facility.capacity}</p>
             <p class="text-sm text-gray-500 mb-1"><span class="font-semibold text-gray-700">Address:</span> ${facility.address}</p>
             <p class="text-sm text-gray-500 mb-1"><span class="font-semibold text-gray-700">Contact:</span> ${facility.contact}</p>
             <p class="text-sm text-gray-500 mb-2"><span class="font-semibold text-gray-700">Time:</span> ${facility.time}</p>
             <p class="text-sm font-semibold text-emerald-600 bg-emerald-50 inline-block px-2 py-1 rounded-md">
               ${facility.distance.toFixed(2)} km away
             </p>
           </div>`
        );

        const marker = new mapboxgl.Marker({
          color: selectedFacility === index ? "#02703f" : "#22b371",
        })
          .setLngLat([facility.lon, facility.lat])
          .setPopup(popup);

        markersRef.current.push(marker);

        marker.addTo(map);

        marker.getElement().addEventListener("click", () => {
          const marker = markersRef.current[index];
          const popup = marker.getPopup();

          if (popup) {
            if (popup.isOpen()) {
              popup.remove();
            } else {
              popup.addTo(mapRef.current!);
            }
          }
          setSelectedFacility(index);
        });

        const directionsBtn = document.getElementById(`directionsBtn${index}`);
        if (directionsBtn) {
          directionsBtn.addEventListener("click", () => {
            getDirections(clientLocation!, [facility.lon, facility.lat]);
          });
        }

        popup.on("close", () => {
          setSelectedFacility(null);
        });
      });

      return () => {
        map.remove();
      };
    }
  }, [clientLocation, selectedFacility]);

  const getDirections = async (
    origin: [number, number],
    destination: [number, number]
  ) => {
    try {
      const response = await fetch(
        `https://api.mapbox.com/directions/v5/mapbox/walking/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?alternatives=true&continue_straight=true&geometries=geojson&language=en&overview=full&steps=true&access_token=${mapboxgl.accessToken}`
      );

      const data = await response.json();

      if (data.code === "Ok" && mapRef.current) {
        const distanceInKm = data.routes[0].distance / 1000;

        const directionsLayerId = "directions";
        if (mapRef.current.getLayer(directionsLayerId)) {
          mapRef.current.removeLayer(directionsLayerId);
          mapRef.current.removeSource(directionsLayerId);
        }

        mapRef.current.addSource(directionsLayerId, {
          type: "geojson",
          data: {
            type: "Feature",
            properties: {},
            geometry: data.routes[0].geometry,
          },
        });

        mapRef.current.addLayer({
          id: directionsLayerId,
          type: "line",
          source: directionsLayerId,
          layout: {
            "line-join": "round",
            "line-cap": "round",
          },
          paint: {
            "line-color": "#3887be",
            "line-width": 5,
            "line-opacity": 0.75,
          },
        });

        const bounds = new mapboxgl.LngLatBounds();
        data.routes[0].geometry.coordinates.forEach((coord: [number, number]) =>
          bounds.extend(coord)
        );
        mapRef.current.fitBounds(bounds, { padding: 20 });

        const routePopup = new mapboxgl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 25,
          className: "h-8",
        })
          .setLngLat(data.routes[0].geometry.coordinates[0])
          .setHTML(
            `<p class="text-lg">Distance to Nearest Facility: ${distanceInKm.toFixed(
              2
            )} km</p>`
          )
          .addTo(mapRef.current);
      }
    } catch (error) {
      console.error("Error fetching directions:", error);
    }
  };

  useEffect(() => {
    if (
      selectedFacility !== null &&
      cardContainerRef.current &&
      mapRef.current
    ) {
      cardContainerRef.current.scrollTo({
        top: selectedFacility * 120,
        behavior: "smooth",
      });
    }
  }, [selectedFacility]);

  useEffect(() => {
    if (selectedFacility !== null && mapRef.current && markersRef.current) {
      const selectedMarker = markersRef.current[selectedFacility];
      const selectedMarkerLngLat = selectedMarker.getLngLat();

      mapRef.current.flyTo({
        center: selectedMarkerLngLat!,
        essential: true,
      });

      markersRef.current.forEach((marker, index) => {
        marker.getElement().addEventListener("click", () => {
          setSelectedFacility(index);
        });
      });

      selectedMarker.getElement().click();
    }
  }, [selectedFacility]);

  return (
    <div className="flex flex-col-reverse md:flex-row pt-24 md:pt-14 my-2 md:mt-8">
      {clientLocation ? (
        <>
          <div
            ref={cardContainerRef}
            className="flex flex-col md:w-1/3 m-4 max-h-[80vh] overflow-y-auto pr-2 pb-4"
          >
            {facilityData.map((info, index) => (
              <div
                key={index}
                className={`p-5 rounded-xl border transition-all duration-300 cursor-pointer mb-5 shadow-sm hover:shadow-md hover:-translate-y-1 ${
                  selectedFacility === index 
                    ? "bg-emerald-50 border-emerald-500 border-l-4 shadow-emerald-100" 
                    : "bg-white border-gray-200 hover:border-emerald-300"
                }`}
                onClick={() => {
                  setSelectedFacility(index);
                }}
              >
                <div className="flex justify-between items-start mb-3">
                  <h2 className="text-xl font-bold text-gray-800 leading-tight pr-2">{info.name}</h2>
                  {info.verified ? (
                    <FaCheckCircle className="text-emerald-500 w-6 h-6 flex-shrink-0" />
                  ) : (
                    <FaTimesCircle className="text-rose-500 w-6 h-6 flex-shrink-0" />
                  )}
                </div>
                <p className="text-sm text-gray-500 mb-1"><span className="font-semibold text-gray-700">Capacity:</span> {info.capacity}</p>
                <p className="text-sm text-gray-500 mb-1"><span className="font-semibold text-gray-700">Address:</span> {info.address}</p>
                <div className="my-3">
                  <p className="text-sm text-gray-500 mb-1">
                    <span className="font-semibold text-gray-700">Contact:</span> {info.contact}
                  </p>
                  <p className="text-sm text-gray-500 mb-3">
                    <span className="font-semibold text-gray-700">Time:</span> {info.time}
                  </p>
                  <p className="text-sm font-semibold text-emerald-700 bg-emerald-100 inline-block px-3 py-1 rounded-full mb-4">
                    {info.distance.toFixed(2)} Km away
                  </p>
                  <div className="flex space-x-4">
                    <button
                      className="btn-md btn-secondary text-sm"
                      id={`directionsBtn${index}`}
                    >
                      Directions
                    </button>

                    <Link href="/recycle" className="btn-md btn-primary text-sm">
                      Book Now
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div ref={mapContainerRef} id="map" className="flex m-4" />
        </>
      ) : (
        <div className="px-4 w-full min-h-[70vh] flex items-center justify-center container my-8">
          <div className="flex flex-col items-center justify-center p-10 bg-white shadow-xl rounded-2xl max-w-2xl border border-gray-100 text-center glass relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-teal-500"></div>
            <div className="w-24 h-24 bg-emerald-50 rounded-full flex items-center justify-center mb-6 shadow-inner">
              <svg className="w-12 h-12 text-emerald-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h2 className="text-gray-800 font-extrabold text-3xl md:text-4xl tracking-tight mb-4">
              Discover Facilities Near You
            </h2>
            <p className="text-gray-500 text-lg md:text-xl mb-8 max-w-lg leading-relaxed">
              We need your location to show the closest and most relevant E-Waste recycling facilities. Please allow location access to continue.
            </p>
            <button 
              onClick={handleAllowLocationClick} 
              className="btn btn-primary text-lg px-8 py-3 shadow-lg hover:shadow-emerald-500/30 transition-all flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
              Allow Location Access
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default FacilityMap;
