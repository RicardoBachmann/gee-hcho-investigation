// === IMPORTS ===
var aoiStats = require("users/rcrdbchmnn/hcho-investigation:analysis/aoi-stats");
var firms = require("users/rcrdbchmnn/hcho-investigation:data-processing/firms");
var hchoProcessor = require("users/rcrdbchmnn/hcho-investigation:data-processing/sentinel5p-hcho");
var no2Processor = require("users/rcrdbchmnn/hcho-investigation:data-processing/sentinel5p-no2");
var ndviProcessor = require("users/rcrdbchmnn/hcho-investigation:data-processing/sentinel2-ndvi");
var raddProcessor = require("users/rcrdbchmnn/hcho-investigation:data-processing/radd");
var criticalZoneProcessor = require("users/rcrdbchmnn/hcho-investigation:analysis/multi-sensor");

// === AREAS OF INTERESTS ===

var AOI_AMAZON = ee.Geometry.Rectangle([-73, -15, -44, 5]);
Map.addLayer(
  ee.Image().paint(AOI_AMAZON, 0, 2),
  { palette: "e37d05" },
  "Area of interest: Amazon",
);

var AOI_TAPAJOS = ee.Geometry.Rectangle([-61, -11, -54, -2]);
Map.addLayer(
  ee.Image().paint(AOI_TAPAJOS, 0, 2),
  { palette: "1d6b99" },
  "Area of interest: Tapajos Basin",
);

// === GET DATA-PROCESSING  ===

var hcho_yearlyAmazon = hchoProcessor.getYearlyComposite("2024", AOI_AMAZON);
var hcho_monthlyAmazon = hchoProcessor.getMonthlyComposite(
  "2024",
  9,
  AOI_AMAZON,
);
var hcho_yearlyTapajos = hchoProcessor.getYearlyComposite("2024", AOI_TAPAJOS);
var hcho_monthlyTapajos = hchoProcessor.getMonthlyComposite(
  "2024",
  9,
  AOI_TAPAJOS,
);
var hcho_anomalyTapajos = hchoProcessor.getAnomalyComposite(AOI_TAPAJOS);

var no2_yearlyAmazon = no2Processor.getYearlyComposite("2024", AOI_AMAZON);
var no2_monthlyAmazon = no2Processor.getMonthlyComposite("2024", 9, AOI_AMAZON);
var no2_yearlyTapajos = no2Processor.getYearlyComposite("2024", AOI_TAPAJOS);
var no2_monthlyTapajos = no2Processor.getMonthlyComposite(
  "2024",
  9,
  AOI_TAPAJOS,
);
var no2_anomalyTapajos = no2Processor.getAnomalyComposite(AOI_TAPAJOS);

var ratioSep2024 = criticalZoneProcessor.getRatioImage(AOI_TAPAJOS);
var ratioThreshold = criticalZoneProcessor.ratioThreshold;

var fire_yearlyAmazon = firms.getYearlyComposite("2024", AOI_AMAZON);
var fire_yearlyTapajos = firms.getYearlyComposite("2024", AOI_TAPAJOS);
var fire_monthlyTapajos = firms.getMonthlyComposite("2024", 9, AOI_TAPAJOS);

var ndvi_yearlyTapajos = ndviProcessor.getYearlyComposite("2019", AOI_TAPAJOS);
var ndvi_yearlyTapajos2024 = ndviProcessor.getYearlyComposite(
  "2024",
  AOI_TAPAJOS,
);
var ndvi_monthlyTapajos = ndviProcessor.getMonthlyComposite(
  "2024",
  9,
  AOI_TAPAJOS,
);
var ndvi_anomalyTapajos = ndviProcessor.getAnomalyComposite(AOI_TAPAJOS);

var radd_monthlyTapajos = raddProcessor.getMonthlyComposite(
  "2024",
  9,
  AOI_TAPAJOS,
);

// === MAP-LAYERS  ===

// Sentinel-2 RGB
var s2_rgb = ee
  .ImageCollection("COPERNICUS/S2_SR_HARMONIZED")
  .filterDate("2024-09-01", "2024-10-01")
  .filterBounds(AOI_TAPAJOS)
  .filter(ee.Filter.lt("CLOUDY_PIXEL_PERCENTAGE", 20))
  .map(function (img) {
    var qa = img.select("QA60");
    var cloudBitMask = 1 << 10;
    var cirrusBitMask = 1 << 11;

    var cloudMask = qa
      .bitwiseAnd(cloudBitMask)
      .eq(0)
      .and(qa.bitwiseAnd(cirrusBitMask).eq(0));
    return img.updateMask(cloudMask).divide(10000);
  })
  .select(["B4", "B3", "B2"])
  .mean()
  .clip(AOI_TAPAJOS);

Map.addLayer(s2_rgb, { min: 0.0, max: 0.3 }, "Sentinel 2 RGB - Sep.2024", true);

// === Main Layers
// Shows spatially where within the AOI the pixels lie above the baseline(2019-2023)

Map.addLayer(
  hcho_anomalyTapajos,
  hchoProcessor.hchoAnomalyVis,
  "HCHO Anomaly Signals - Sep.2024",
  false,
);
Map.addLayer(
  no2_anomalyTapajos,
  no2Processor.no2AnomalyVis,
  "NO2 Anomaly Signals - Sep.2024",
  false,
);

// HCHO/NO2 Discriminator
Map.addLayer(
  ratioSep2024,
  criticalZoneProcessor.ratioVis,
  "HCHO/NO2 Ratio - Sep.2024",
  false,
);

// Environmental Stressors
Map.addLayer(
  ndvi_anomalyTapajos,
  ndviProcessor.ndviAnomalyVis,
  "NDVI Anomaly Signals - Sep.2024",
  true,
);
Map.addLayer(
  ndvi_monthlyTapajos,
  ndviProcessor.ndviVis,
  "NDVI Signals - Sep.2024",
  false,
);
Map.addLayer(
  fire_monthlyTapajos,
  firms.firesVis,
  "FIRMS Fires - Sep.2024",
  false,
);
Map.addLayer(
  radd_monthlyTapajos,
  raddProcessor.raddVis,
  "RADD Disturbance - Sep.2024",
  true,
);

// Critical Zones
Map.addLayer(
  criticalZoneProcessor.getCriticalZones(AOI_TAPAJOS).selfMask(),
  { palette: ["red"] },
  "Critical Zones - Sep.2024",
  true,
);

// === Comparison Layers (inactive)
/*
  Map.addLayer(hcho_yearlyAmazon, hchoProcessor.hchoVis, "HCHO Amazon - Year.2024", false);
  Map.addLayer(hcho_yearlyTapajos, hchoProcessor.hchoVis, "HCHO Tapajos - Year.2024", false);
  Map.addLayer(hcho_monthlyAmazon, hchoProcessor.hchoVis, "HCHO Amazon - Sep.2024", false);
  Map.addLayer(hcho_monthlyTapajos, hchoProcessor.hchoVis, "HCHO Tapajos - Sep.2024", false);
 
  Map.addLayer(no2_yearlyAmazon, no2Processor.no2Vis, "NO2 Amazon - Year.2024", false);
  Map.addLayer(no2_yearlyTapajos, no2Processor.no2Vis, "NO2 Tapajos - Year.2024", false);
  Map.addLayer(no2_monthlyAmazon, no2Processor.no2Vis, "NO2 Amazon - Sep.2024", false);
  Map.addLayer(no2_monthlyTapajos, no2Processor.no2Vis, "NO2 Tapajos - Sep.2024", false);
  
  Map.addLayer(fire_yearlyAmazon, firms.firesVis, "FIRMS Fires Amazon - Year.2024", false);
  Map.addLayer(fire_yearlyTapajos, firms.firesVis, "FIRMS Fires Tapajos - Year.2024", false);

  Map.addLayer(ndvi_yearlyTapajos, ndviProcessor.ndviVis, "NDVI Tapajos - Year.2019", false);
  Map.addLayer(ndvi_yearlyTapajos2024, ndviProcessor.ndviVis, "NDVI Tapajos - Year.2024", false);
  Map.addLayer(ndvi_monthlyTapajos, ndviProcessor.ndviVis, "NDVI Tapajos - Sep.2024", false);
  */


// === ANALYSIS ===

// --- A1: Dahinter steckt deine Annahme aus der Methodik: Feuer setzt viel NO₂ frei, also muss der Ratio dort niedrig sein. A1 prüft das in drei Schritten:

var firePixels = fire_monthlyTapajos.unmask(0).gt(0);
var ratioAtFire = ratioSep2024.updateMask(firePixels);

print('A1 Ratio at fire pixels:', ratioAtFire.reduceRegion({
  reducer: ee.Reducer.mean().combine(ee.Reducer.percentile([25,50,75]), "", true),
  geometry: AOI_TAPAJOS, scale: 1113, maxPixels: 1e10
}));

print('A1 Share of fire pixels with ratio > 25:', ratioAtFire.gt(25).reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: AOI_TAPAJOS, scale: 1113, maxPixels: 1e10
}));
   
// --- A2: AOI statistics 
print('A2 NO2 anomaly percentiles:', no2_anomalyTapajos.reduceRegion({
  reducer: ee.Reducer.minMax().combine(ee.Reducer.percentile([5,25,50,75,95,98]), "", true),
  geometry: AOI_TAPAJOS, scale: 1113, maxPixels: 1e10
}));

print('A2 HCHO mean Sep 2024:', hcho_monthlyTapajos.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: AOI_TAPAJOS, scale: 1113, maxPixels: 1e10
}));

print('A2 HCHO annomaly mean:', hcho_anomalyTapajos.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: AOI_TAPAJOS, scale: 1113, maxPixels: 1e10
}));

print('A2 AOI % above HCHO threshold:', hcho_anomalyTapajos.gt(0.00015).reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: AOI_TAPAJOS, scale: 1113, maxPixels: 1e10
}));


print('A2 NDVI anomaly mean:', ndvi_anomalyTapajos.reduceRegion({
  reducer: ee.Reducer.mean(),
  geometry: AOI_TAPAJOS, scale:50, maxPixels: 1e10
}));
   

 





// === CHARTS ===

aoiStats.buildAnnualChart(AOI_AMAZON, AOI_TAPAJOS);
aoiStats.buildMonthlyChart(AOI_AMAZON, AOI_TAPAJOS);
aoiStats.buildYearlySeptemberHchoChart(AOI_TAPAJOS);

aoiStats.buildAnnualNo2Chart(AOI_AMAZON, AOI_TAPAJOS);
aoiStats.buildMonthlyNo2Chart(AOI_AMAZON, AOI_TAPAJOS);
aoiStats.buildYearlySeptemberNo2Chart(AOI_TAPAJOS);

aoiStats.buildAnnualFirmsChart(AOI_AMAZON, AOI_TAPAJOS);
aoiStats.buildMonthlyFirmsChart(AOI_AMAZON, AOI_TAPAJOS);

aoiStats.buildYearlySeptemberNdviChart(AOI_TAPAJOS);
aoiStats.buildYearlySeptemberRatioChart(AOI_TAPAJOS, ratioThreshold);


// SAMPLING (Discriminator scatter plot)
 var sampleStack = hcho_monthlyTapajos.rename('hcho')
  .addBands(no2_monthlyTapajos.rename('no2'))
  .addBands(hcho_anomalyTapajos.rename('hcho_anom'))
  .addBands(ndvi_anomalyTapajos.rename('ndvi_anom'))
  .addBands(firePixels.rename('fire'))
  .addBands(radd_monthlyTapajos.unmask(0).gt(0).rename('radd'));
 
 var samplePoints = sampleStack.sample({
   region: AOI_TAPAJOS,
   scale: 1113,
   numPixels: 2000,
   seed: 42,
   dropNulls: false,
   geometries: true
 });
 
 print('A3 First 5 points:', samplePoints.limit(5));
 
 var samplePointsCoords = samplePoints.map(function(f) {
   var coords = f.geometry().coordinates();
   return f.set('lon', coords.get(0)).set('lat', coords.get(1));
 });
 
 print('Sample size:', samplePoints.size());
 
 Export.table.toDrive({
   collection: samplePointsCoords,
   description: "pixel-sample-tapajos-2024-09",
   fileFormat: 'CSV',
   selectors: ['hcho', 'hcho_anom', 'no2', 'ndvi_anom', 'fire', 'radd', 'lon', 'lat']
 });
