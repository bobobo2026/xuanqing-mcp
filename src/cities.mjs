/**
 * Built-in longitude & IANA timezone directory for major Chinese and global cities.
 * Used for deterministic True Solar Time (真太阳时) correction without requiring external API keys.
 */

export const CITY_DIRECTORY = [
  // Direct-controlled municipalities & major Chinese cities
  { name: "北京", aliases: ["北京市", "Beijing"], longitude: 116.4074, latitude: 39.9042, timeZoneId: "Asia/Shanghai" },
  { name: "上海", aliases: ["上海市", "Shanghai"], longitude: 121.4737, latitude: 31.2304, timeZoneId: "Asia/Shanghai" },
  { name: "天津", aliases: ["天津市", "Tianjin"], longitude: 117.2009, latitude: 39.0842, timeZoneId: "Asia/Shanghai" },
  { name: "重庆", aliases: ["重庆市", "Chongqing"], longitude: 106.5516, latitude: 29.5630, timeZoneId: "Asia/Shanghai" },
  { name: "广州", aliases: ["广州市", "Guangzhou"], longitude: 113.2644, latitude: 23.1291, timeZoneId: "Asia/Shanghai" },
  { name: "深圳", aliases: ["深圳市", "Shenzhen"], longitude: 114.0579, latitude: 22.5431, timeZoneId: "Asia/Shanghai" },
  { name: "杭州", aliases: ["杭州市", "Hangzhou"], longitude: 120.1551, latitude: 30.2741, timeZoneId: "Asia/Shanghai" },
  { name: "南京", aliases: ["南京市", "Nanjing"], longitude: 118.7969, latitude: 32.0603, timeZoneId: "Asia/Shanghai" },
  { name: "苏州", aliases: ["苏州市", "Suzhou"], longitude: 120.5853, latitude: 31.2989, timeZoneId: "Asia/Shanghai" },
  { name: "成都", aliases: ["成都市", "Chengdu"], longitude: 104.0668, latitude: 30.5728, timeZoneId: "Asia/Shanghai" },
  { name: "武汉", aliases: ["武汉市", "Wuhan"], longitude: 114.3054, latitude: 30.5931, timeZoneId: "Asia/Shanghai" },
  { name: "西安", aliases: ["西安市", "Xi'an", "Xian"], longitude: 108.9398, latitude: 34.3416, timeZoneId: "Asia/Shanghai" },
  { name: "郑州", aliases: ["郑州市", "Zhengzhou"], longitude: 113.6254, latitude: 34.7466, timeZoneId: "Asia/Shanghai" },
  { name: "长沙", aliases: ["长沙市", "Changsha"], longitude: 112.9388, latitude: 28.2282, timeZoneId: "Asia/Shanghai" },
  { name: "合肥", aliases: ["合肥市", "Hefei"], longitude: 117.2272, latitude: 31.8206, timeZoneId: "Asia/Shanghai" },
  { name: "福州", aliases: ["福州市", "Fuzhou"], longitude: 119.2965, latitude: 26.0745, timeZoneId: "Asia/Shanghai" },
  { name: "厦门", aliases: ["厦门市", "Xiamen"], longitude: 118.0894, latitude: 24.4798, timeZoneId: "Asia/Shanghai" },
  { name: "济南", aliases: ["济南市", "Jinan"], longitude: 117.1205, latitude: 36.6519, timeZoneId: "Asia/Shanghai" },
  { name: "青岛", aliases: ["青岛市", "Qingdao"], longitude: 120.3826, latitude: 36.0671, timeZoneId: "Asia/Shanghai" },
  { name: "沈阳", aliases: ["沈阳市", "Shenyang"], longitude: 123.4315, latitude: 41.8057, timeZoneId: "Asia/Shanghai" },
  { name: "大连", aliases: ["大连市", "Dalian"], longitude: 121.6147, latitude: 38.9140, timeZoneId: "Asia/Shanghai" },
  { name: "长春", aliases: ["长春市", "Changchun"], longitude: 125.3235, latitude: 43.8171, timeZoneId: "Asia/Shanghai" },
  { name: "哈尔滨", aliases: ["哈尔滨市", "Harbin"], longitude: 126.5350, latitude: 45.8038, timeZoneId: "Asia/Shanghai" },
  { name: "石家庄", aliases: ["石家庄市", "Shijiazhuang"], longitude: 114.5149, latitude: 38.0428, timeZoneId: "Asia/Shanghai" },
  { name: "太原", aliases: ["太原市", "Taiyuan"], longitude: 112.5489, latitude: 37.8706, timeZoneId: "Asia/Shanghai" },
  { name: "呼和浩特", aliases: ["呼和浩特市", "Hohhot"], longitude: 111.7492, latitude: 40.8426, timeZoneId: "Asia/Shanghai" },
  { name: "南昌", aliases: ["南昌市", "Nanchang"], longitude: 115.8582, latitude: 28.6829, timeZoneId: "Asia/Shanghai" },
  { name: "南宁", aliases: ["南宁市", "Nanning"], longitude: 108.3665, latitude: 22.8170, timeZoneId: "Asia/Shanghai" },
  { name: "海口", aliases: ["海口市", "Haikou"], longitude: 110.3312, latitude: 20.0319, timeZoneId: "Asia/Shanghai" },
  { name: "三亚", aliases: ["三亚市", "Sanya"], longitude: 109.5119, latitude: 18.2528, timeZoneId: "Asia/Shanghai" },
  { name: "贵阳", aliases: ["贵阳市", "Guiyang"], longitude: 106.6302, latitude: 26.6477, timeZoneId: "Asia/Shanghai" },
  { name: "昆明", aliases: ["昆明市", "Kunming"], longitude: 102.8329, latitude: 24.8801, timeZoneId: "Asia/Shanghai" },
  { name: "拉萨", aliases: ["拉萨市", "Lhasa"], longitude: 91.1721, latitude: 29.6525, timeZoneId: "Asia/Shanghai" },
  { name: "兰州", aliases: ["兰州市", "Lanzhou"], longitude: 103.8343, latitude: 36.0611, timeZoneId: "Asia/Shanghai" },
  { name: "西宁", aliases: ["西宁市", "Xining"], longitude: 101.7782, latitude: 36.6171, timeZoneId: "Asia/Shanghai" },
  { name: "银川", aliases: ["银川市", "Yinchuan"], longitude: 106.2309, latitude: 38.4872, timeZoneId: "Asia/Shanghai" },
  { name: "乌鲁木齐", aliases: ["乌鲁木齐市", "Urumqi", "Ürümqi"], longitude: 87.6168, latitude: 43.8256, timeZoneId: "Asia/Shanghai" },
  { name: "喀什", aliases: ["喀什市", "Kashgar"], longitude: 75.9898, latitude: 39.4677, timeZoneId: "Asia/Shanghai" },
  { name: "宁波", aliases: ["宁波市", "Ningbo"], longitude: 121.5440, latitude: 29.8683, timeZoneId: "Asia/Shanghai" },
  { name: "温州", aliases: ["温州市", "Wenzhou"], longitude: 120.6994, latitude: 27.9943, timeZoneId: "Asia/Shanghai" },
  { name: "无锡", aliases: ["无锡市", "Wuxi"], longitude: 120.3119, latitude: 31.4912, timeZoneId: "Asia/Shanghai" },
  { name: "东莞", aliases: ["东莞市", "Dongguan"], longitude: 113.7518, latitude: 23.0207, timeZoneId: "Asia/Shanghai" },
  { name: "佛山", aliases: ["佛山市", "Foshan"], longitude: 113.1214, latitude: 23.0215, timeZoneId: "Asia/Shanghai" },
  { name: "珠海", aliases: ["珠海市", "Zhuhai"], longitude: 113.5767, latitude: 22.2707, timeZoneId: "Asia/Shanghai" },
  { name: "泉州", aliases: ["泉州市", "Quanzhou"], longitude: 118.6757, latitude: 24.8741, timeZoneId: "Asia/Shanghai" },
  { name: "香港", aliases: ["香港特别行政区", "Hong Kong", "HK"], longitude: 114.1694, latitude: 22.3193, timeZoneId: "Asia/Hong_Kong" },
  { name: "澳门", aliases: ["澳门特别行政区", "Macau", "Macao"], longitude: 113.5439, latitude: 22.1987, timeZoneId: "Asia/Macau" },
  { name: "台北", aliases: ["台北市", "臺北", "臺北市", "Taipei"], longitude: 121.5654, latitude: 25.0330, timeZoneId: "Asia/Taipei" },
  { name: "高雄", aliases: ["高雄市", "Kaohsiung"], longitude: 120.3014, latitude: 22.6273, timeZoneId: "Asia/Taipei" },
  { name: "台中", aliases: ["台中市", "臺中", "Taichung"], longitude: 120.6736, latitude: 24.1477, timeZoneId: "Asia/Taipei" },
  // Global hubs (diaspora & international users)
  { name: "新加坡", aliases: ["Singapore", "SG"], longitude: 103.8198, latitude: 1.3521, timeZoneId: "Asia/Singapore" },
  { name: "吉隆坡", aliases: ["Kuala Lumpur", "KL"], longitude: 101.6869, latitude: 3.1390, timeZoneId: "Asia/Kuala_Lumpur" },
  { name: "东京", aliases: ["東京", "Tokyo"], longitude: 139.6917, latitude: 35.6895, timeZoneId: "Asia/Tokyo" },
  { name: "首尔", aliases: ["Seoul"], longitude: 126.9780, latitude: 37.5665, timeZoneId: "Asia/Seoul" },
  { name: "悉尼", aliases: ["Sydney"], longitude: 151.2093, latitude: -33.8688, timeZoneId: "Australia/Sydney" },
  { name: "墨尔本", aliases: ["Melbourne"], longitude: 144.9631, latitude: -37.8136, timeZoneId: "Australia/Melbourne" },
  { name: "伦敦", aliases: ["London"], longitude: -0.1276, latitude: 51.5072, timeZoneId: "Europe/London" },
  { name: "巴黎", aliases: ["Paris"], longitude: 2.3522, latitude: 48.8566, timeZoneId: "Europe/Paris" },
  { name: "柏林", aliases: ["Berlin"], longitude: 13.4050, latitude: 52.5200, timeZoneId: "Europe/Berlin" },
  { name: "纽约", aliases: ["New York", "NYC"], longitude: -74.0060, latitude: 40.7128, timeZoneId: "America/New_York" },
  { name: "旧金山", aliases: ["三藩市", "San Francisco", "SF"], longitude: -122.4194, latitude: 37.7749, timeZoneId: "America/Los_Angeles" },
  { name: "洛杉矶", aliases: ["Los Angeles", "LA"], longitude: -118.2437, latitude: 34.0522, timeZoneId: "America/Los_Angeles" },
  { name: "西雅图", aliases: ["Seattle"], longitude: -122.3321, latitude: 47.6062, timeZoneId: "America/Los_Angeles" },
  { name: "温哥华", aliases: ["Vancouver"], longitude: -123.1207, latitude: 49.2827, timeZoneId: "America/Vancouver" },
  { name: "多伦多", aliases: ["Toronto"], longitude: -79.3832, latitude: 43.6532, timeZoneId: "America/Toronto" }
];

function norm(value) {
  return String(value ?? "").trim().toLowerCase().replace(/[\s,，·.-]+/gu, "");
}

export function resolveCity(cityQuery) {
  const q = norm(cityQuery);
  if (!q) return null;
  for (const city of CITY_DIRECTORY) {
    const candidates = [city.name, ...city.aliases].map(norm);
    if (candidates.includes(q)) return city;
  }
  for (const city of CITY_DIRECTORY) {
    const candidates = [city.name, ...city.aliases].map(norm);
    if (candidates.some((c) => q.includes(c) || c.includes(q))) return city;
  }
  return null;
}
