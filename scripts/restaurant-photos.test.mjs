import test from "node:test";
import assert from "node:assert/strict";
import { loadDiscovery } from "./helpers/discovery.mjs";
const { storedRestaurantPhoto }=loadDiscovery("src/lib/restaurantPhotos.ts");
test("overseas restaurant photos never reuse Google API or Google-hosted photo URLs",()=>{
 for(const url of ["https://places.googleapis.com/v1/places/place/photos/photo/media?key=not-a-key","https://maps.googleapis.com/maps/api/place/photo?photo_reference=test","https://lh3.googleusercontent.com/places/test","https://lh3.ggpht.com/photo","https://www.google.com/maps/photo",null,"","javascript:alert(1)"])assert.equal(storedRestaurantPhoto(url),null);
 for(const url of ["/library-images/restaurant.jpg","https://project.supabase.co/storage/v1/object/public/review-thumbnails/owner/photo.webp","https://restaurant.example/images/menu.jpg"])assert.equal(storedRestaurantPhoto(url),url);
 assert.equal(storedRestaurantPhoto("//places.googleapis.com/photo"),null);
});
