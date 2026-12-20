// scienceCards.js - 12 bilingual (EN/TR) Science Cards with verified direct institutional & peer-reviewed sources

const ScienceCardsData = [
    {
        id: 'urban_trees',
        icon: '🌳',
        category: 'cooling',
        unlockRule: { type: 'placedItem', itemIds: ['sapling'] },
        en: {
            title: 'Urban Trees, Shade & Maturation',
            unlockHint: 'Plant your first Sapling on a sidewalk or in a park (2016).',
            whatItDoes: 'Saplings planted in 2016 provide only modest local cooling while young, then mature into full shade trees in 2026. Mature trees strongly reduce neighborhood heat risk, add stormwater capture, and support pedestrian comfort along walking routes.',
            howItWorks: 'Tree canopies block incoming solar radiation before it heats dark asphalt and concrete, while leaves cool surrounding air through evapotranspiration (the release of water vapor through leaf pores, which absorbs heat energy). Tree roots and soil pits also intercept rainfall and help water soak into the ground.',
            scaleOfImpact: 'Cooling is strongest directly beneath the canopy and along shaded street blocks. Research shows meaningful neighborhood air-temperature drops emerge as tree canopy cover builds across a block rather than from a single isolated tree; in the game, individual trees cool their assigned neighborhood block first while citywide average temperature changes more gradually.',
            limitations: 'Young saplings cannot cool like mature trees—canopy growth takes years and depends on species choice, soil volume, watering during establishment, and pruning care. In severe drought, water-stressed trees transpire less, and street trees alone capture far less carbon than decarbonizing electricity and transport.',
            sources: [
                {
                    title: 'Using Trees and Vegetation to Reduce Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands'
                },
                {
                    title: 'Soak Up the Rain: Trees Help Reduce Runoff',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-trees-help-reduce-runoff'
                },
                {
                    title: 'Scale-dependent interactions between tree canopy cover and impervious surfaces reduce daytime urban heat during summer',
                    org: 'Ziter, C. D., Pedersen, E. J., Kucharik, C. J., & Turner, M. G. (PNAS)',
                    year: '2019',
                    url: 'https://doi.org/10.1073/pnas.1817561116'
                },
                {
                    title: 'Urban greening to cool towns and cities: A systematic review of the empirical evidence',
                    org: 'Bowler, D. E., Buyung-Ali, L., Knight, T. M., & Pullin, A. S. (Landscape and Urban Planning)',
                    year: '2010',
                    url: 'https://doi.org/10.1016/j.landurbplan.2010.05.006'
                }
            ]
        },
        tr: {
            title: 'Kent Ağaçları, Gölge ve Büyüme Süreci',
            unlockHint: 'Bir kaldırıma veya parka ilk Fidanınızı dikin (2016).',
            whatItDoes: '2016\'da dikilen fidanlar gençken yalnızca sınırlı yerel serinleme sağlar; 2026\'da ise yetişkin gölge ağaçlarına dönüşür. Yetişkin ağaçlar mahalle ısı riskini belirgin biçimde azaltır, yağmur suyunu tutmaya yardımcı olur ve yürüyüş rotalarını serinletir.',
            howItWorks: 'Ağaç taçları güneş ışınlarını koyu asfalt ve betona ulaşmadan engeller. Yapraklar aynı zamanda evapotranspirasyon (yaprak gözeneklerinden su buharı salınımı) yoluyla ısı enerjisi emerek çevredeki havayı serinletir. Kökler ve toprak yatakları yağmuru yakalayıp toprağa sızmasına destek olur.',
            scaleOfImpact: 'Serinleme en güçlü şekilde ağaç gölgesinin altında ve gölgelenen sokak bloğunda hissedilir. Araştırmalar, belirgin mahalle havası serinlemesinin tek bir ağaçtan ziyade blok ölçeğinde ağaç örtüsü arttıkça ortaya çıktığını gösterir; oyunda da ağaçlar önce kendi mahalle bloğunu serinletir, şehir ortalaması ise daha kademeli değişir.',
            limitations: 'Genç fidanlar yetişkin ağaçlar gibi serinletemez; taç gelişimi yıllar alır ve tür seçimine, toprak hacmine, ilk yıllarda sulamaya ve bakıma bağlıdır. Şiddetli kuraklıkta su stresi yaşayan ağaçlar daha az terler; ayrıca kent ağaçları elektrik ve ulaşımı karbonsuzlaştırmanın yerini tutamaz.',
            sources: [
                {
                    title: 'Using Trees and Vegetation to Reduce Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-trees-and-vegetation-reduce-heat-islands'
                },
                {
                    title: 'Soak Up the Rain: Trees Help Reduce Runoff',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-trees-help-reduce-runoff'
                },
                {
                    title: 'Scale-dependent interactions between tree canopy cover and impervious surfaces reduce daytime urban heat during summer',
                    org: 'Ziter, C. D., Pedersen, E. J., Kucharik, C. J., & Turner, M. G. (PNAS)',
                    year: '2019',
                    url: 'https://doi.org/10.1073/pnas.1817561116'
                },
                {
                    title: 'Urban greening to cool towns and cities: A systematic review of the empirical evidence',
                    org: 'Bowler, D. E., Buyung-Ali, L., Knight, T. M., & Pullin, A. S. (Landscape and Urban Planning)',
                    year: '2010',
                    url: 'https://doi.org/10.1016/j.landurbplan.2010.05.006'
                }
            ]
        }
    },
    {
        id: 'green_roofs',
        icon: '🌿',
        category: 'cooling',
        unlockRule: { type: 'placedItem', itemIds: ['greenRoof'] },
        en: {
            title: 'Green Roofs: Thermal & Stormwater Co-Benefits',
            unlockHint: 'Install your first Green Roof Garden on a building rooftop.',
            whatItDoes: 'Green Roof Gardens reduce local block heat risk, lower indoor cooling energy demand, contribute to flood preparedness, and add stormwater retention points to the city\'s composite Water Security index.',
            howItWorks: 'A green roof layers waterproof membranes, drainage, growing soil (substrate), and living plants over a roof deck. Plants and moist soil shade the roof, cool via evapotranspiration, insulate upper floors against heat transfer, and absorb rainwater like a sponge before releasing excess water slowly.',
            scaleOfImpact: 'The largest thermal benefit occurs at the building surface and top-floor interior, cutting air-conditioning demand and waste heat. When installed across multiple buildings in a district, green roofs also reduce neighborhood surface heat and delay peak stormwater runoff into street drains.',
            limitations: 'Green roofs cost more upfront than conventional roofs, require structural load checks (especially on older buildings), and need periodic irrigation and maintenance in dry Mediterranean summers. Once soil saturates during an extreme cloudburst, overflow still requires street-level drainage.',
            sources: [
                {
                    title: 'Using Green Roofs to Reduce Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands'
                },
                {
                    title: 'Soak Up the Rain: Green Roofs',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-green-roofs'
                },
                {
                    title: 'Beating the Heat: A Sustainable Cooling Handbook for Cities',
                    org: 'United Nations Environment Programme (UNEP)',
                    year: '2021',
                    url: 'https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities'
                }
            ]
        },
        tr: {
            title: 'Yeşil Çatılar: Isı ve Yağmur Suyu Ortak Faydaları',
            unlockHint: 'Bir bina çatısına ilk Yeşil Çatı Bahçenizi kurun.',
            whatItDoes: 'Yeşil Çatı Bahçeleri yerel mahalle ısı riskini düşürür, binaların soğutma enerjisi ihtiyacını azaltır, ani sel hazırlığına katkı sağlar ve şehrin bileşik Su Güvenliği göstergesine yağmur suyu tutma puanı ekler.',
            howItWorks: 'Yeşil çatı; su yalıtım katmanı, drenaj, yetiştirme toprağı ve canlı bitkilerden oluşur. Bitkiler ve nemli toprak çatı yüzeyini gölgeler, evapotranspirasyonla serinletir, üst katları ısı geçişine karşı yalıtır ve yağmur suyunu sünger gibi emerek drenaja yavaşça bırakır.',
            scaleOfImpact: 'En büyük ısıl fayda çatı yüzeyinde ve binanın üst katlarında görülür; klima yükünü ve dışarı atılan atık ısıyı azaltır. Bir ilçede birden fazla binaya uygulandığında mahalle yüzey ısısını düşürür ve taşkın anındaki ani akış zirvesini geciktirir.',
            limitations: 'Yeşil çatılar geleneksel çatılara göre daha yüksek kurulum maliyeti gerektirir, özellikle eski binalarda taşıyıcı yük kontrolü ister ve kurak Akdeniz yazlarında düzenli bakım ile sulamaya ihtiyaç duyar. Aşırı sağanakta toprak doyduğunda fazla suyun sokak drenajına yönlendirilmesi gerekir.',
            sources: [
                {
                    title: 'Using Green Roofs to Reduce Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands'
                },
                {
                    title: 'Soak Up the Rain: Green Roofs',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-green-roofs'
                },
                {
                    title: 'Beating the Heat: A Sustainable Cooling Handbook for Cities',
                    org: 'Birleşmiş Milletler Çevre Programı (UNEP)',
                    year: '2021',
                    url: 'https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities'
                }
            ]
        }
    },
    {
        id: 'permeable_pavement',
        icon: '🧱',
        category: 'water',
        unlockRule: { type: 'placedItem', itemIds: ['permeablePavement'] },
        en: {
            title: 'Permeable Pavement & Urban Infiltration',
            unlockHint: 'Install your first Permeable Pavement on a road lane.',
            whatItDoes: 'Permeable Pavement improves flood preparedness, raises the composite Water Security index through runoff infiltration, and modestly reduces local street heat compared with dark, sealed asphalt.',
            howItWorks: 'Unlike conventional impervious asphalt (which blocks water from entering the ground), permeable pavers, porous asphalt, or pervious concrete contain interconnected pores above a crushed-stone reservoir bed. Rainwater drains through the surface, filters through stone layers, and infiltrates into underlying soil instead of rushing down streets.',
            scaleOfImpact: 'Runoff reduction is most immediate along the paved street segment and downstream intersections prone to flash flooding. Across a neighborhood, replacing sealed surfaces lowers peak storm-drain overload and slightly moderates pavement heat storage.',
            limitations: 'Pores clog over time with dust, leaves, and sediment unless periodically vacuum-swept. Permeable surfaces perform poorly over dense clay soils, steep slopes, or high groundwater tables without underdrains, and heavy truck traffic can damage lighter paver designs.',
            sources: [
                {
                    title: 'Soak Up the Rain: Permeable Pavement',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-permeable-pavement'
                },
                {
                    title: 'Using Cool Pavements to Reduce Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-cool-pavements-reduce-heat-islands'
                }
            ]
        },
        tr: {
            title: 'Geçirgen Zemin ve Kentsel Sızdırma',
            unlockHint: 'Bir yol şeridine ilk Geçirgen Zemin uygulamasını yerleştirin.',
            whatItDoes: 'Geçirgen Zemin ani sel hazırlığını güçlendirir, yüzey akışını emerek bileşik Su Güvenliği göstergesini yükseltir ve koyu, geçirimsiz asfalta kıyasla sokak ısısını ölçülü biçimde azaltır.',
            howItWorks: 'Suyu geçirmeyen klasik asfaltın aksine geçirgen parke, gözenekli asfalt veya geçirgen beton; altında kırma taş haznesi bulunan bağlantılı boşluklar içerir. Yağmur suyu yüzeyden hızla sızar, taş katmanlarda süzülür ve sokakta sele dönüşmeden toprağa ulaşır.',
            scaleOfImpact: 'Yüzey akışındaki azalma en hızlı şekilde uygulanan sokak kesiminde ve sel riski taşıyan alt kavşaklarda görülür. Mahalle genelinde geçirimsiz yüzeylerin azalması yağmur suyu kanallarındaki aşırı yükü hafifletir ve zemin ısı depolamasını bir miktar düşürür.',
            limitations: 'Gözenekler zamanla toz, yaprak ve tortuyla tıkanabileceğinden düzenli vakumlu süpürme bakımı gerekir. Killi zeminlerde, dik eğimlerde veya yüksek yeraltı su seviyesinde alt drenaj borusu olmadan verimi düşer; ağır kamyon trafiği hafif kaplamalara zarar verebilir.',
            sources: [
                {
                    title: 'Soak Up the Rain: Permeable Pavement',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-permeable-pavement'
                },
                {
                    title: 'Using Cool Pavements to Reduce Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-cool-pavements-reduce-heat-islands'
                }
            ]
        }
    },
    {
        id: 'rainwater_harvesting',
        icon: '🪣',
        category: 'water',
        unlockRule: { type: 'placedItem', itemIds: ['rainCollector', 'waterSaving'] },
        en: {
            title: 'Rainwater Harvesting & Water Conservation',
            unlockHint: 'Build a Rainwater Collector or Water-Saving Infrastructure.',
            whatItDoes: 'Rainwater Collectors and Water-Saving Infrastructure are the strongest drivers of Water Security in the game and directly protect neighborhoods against Water Crisis and Flash Flood impacts.',
            howItWorks: 'Rainwater harvesting channels roof runoff through gutters and screens into cisterns or storage tanks for later non-potable uses such as irrigating street trees, parks, or flushing toilets. Water-saving fixtures (low-flow taps, leak detection, greywater reuse) cut daily municipal demand before shortages hit.',
            scaleOfImpact: 'Storage cisterns protect individual buildings and blocks during dry spells while shaving peak roof runoff during heavy storms. Combined across a district, demand reduction and local storage ease pressure on regional reservoirs and municipal pumping systems.',
            limitations: 'Harvested rainwater is NOT automatically safe to drink without filtration and disinfection; it primarily offsets non-potable uses. Cisterns also depend on seasonal rainfall—during multi-month Mediterranean droughts, empty tanks cannot create water, making conservation and leak reduction essential alongside storage.',
            sources: [
                {
                    title: 'What You Can Do to Soak Up the Rain (Rain Barrels & Cisterns)',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/soakuptherain/what-you-can-do-soak-rain'
                },
                {
                    title: 'WaterSense: Statistics and Facts',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/watersense/statistics-and-facts'
                },
                {
                    title: 'Water Security and the Global Water Agenda',
                    org: 'UN-Water Task Force on Water Security',
                    year: '2013',
                    url: 'https://www.unwater.org/publications/water-security-and-global-water-agenda'
                }
            ]
        },
        tr: {
            title: 'Yağmur Suyu Hasadı ve Su Tasarrufu',
            unlockHint: 'Bir Yağmur Suyu Toplayıcı veya Su Tasarrufu Altyapısı kurun.',
            whatItDoes: 'Yağmur Suyu Toplayıcılar ve Su Tasarrufu Altyapısı oyunda Su Güvenliğini en güçlü artıran araçlardır ve mahalleleri Su Krizi ile Ani Sel etkilerine karşı doğrudan korur.',
            howItWorks: 'Yağmur suyu hasadı, çatılardan akan suyu oluk ve filtreler aracılığıyla sarnıç veya depolara yönlendirir; bu su ağaç sulama, park bakımı veya rezervuar gibi içme dışı kullanımlarda değerlendirilir. Su tasarrufu sistemleri (düşük debili armatürler, kaçak tespiti, gri su kullanımı) ise kuraklık başlamadan günlük şebeke tüketimini azaltır.',
            scaleOfImpact: 'Su depoları kurak dönemlerde binalara ve mahalle bloklarına ek güvence sağlarken sağanaklarda çatı akış zirvesini düşürür. İlçe genelinde tasarruf ve yerel depolama birlikte uygulandığında barajlar ve şebeke pompaları üzerindeki baskı azalır.',
            limitations: 'Toplanan yağmur suyu arıtma ve dezenfeksiyon olmadan içme suyu olarak kullanılamaz; öncelikle içme dışı ihtiyaçları karşılar. Depolar mevsimsel yağışa bağlıdır: uzun Akdeniz kuraklıklarında boşalan tanklar yeni su üretemez, bu nedenle tasarruf ve kayıp-kaçak önleme depolama kadar kritiktir.',
            sources: [
                {
                    title: 'What You Can Do to Soak Up the Rain (Rain Barrels & Cisterns)',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/soakuptherain/what-you-can-do-soak-rain'
                },
                {
                    title: 'WaterSense: Statistics and Facts',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/watersense/statistics-and-facts'
                },
                {
                    title: 'Water Security and the Global Water Agenda',
                    org: 'UN-Water Su Güvenliği Görev Gücü',
                    year: '2013',
                    url: 'https://www.unwater.org/publications/water-security-and-global-water-agenda'
                }
            ]
        }
    },
    {
        id: 'cooling_fountains',
        icon: '⛲',
        category: 'cooling',
        unlockRule: { type: 'placedItem', itemIds: ['fountain'] },
        en: {
            title: 'Cooling Fountains & Pedestrian Microclimates',
            unlockHint: 'Place your first Cooling Fountain on a sidewalk or in a park.',
            whatItDoes: 'Cooling Fountains provide localized pedestrian heat relief (and count toward Heatwave cooling units). Crucially, a Cooling Fountain is a water-using evaporative cooling feature—NOT a vegetated rain garden—so each fountain reduces the composite Water Security index by 4 points and does not protect against flash floods.',
            howItWorks: 'Misting and water fountains cool nearby air via evaporative cooling: fine water droplets absorb thermal energy from the surrounding air as they turn into vapor. Unlike Shade Awnings (which block incoming sunlight without using water), cooling fountains depend on continuous water flow and low-to-moderate humidity.',
            scaleOfImpact: 'Cooling fountains act only at the pedestrian micro-scale—a few meters around a plaza, sidewalk, or bench. They do not significantly cool citywide ambient air temperature on their own; their value is localized thermal relief for walkers.',
            limitations: 'Evaporative cooling fountains consume municipal water (creating a clear trade-off during droughts), lose cooling efficiency in humid coastal air where water evaporates slowly, and require regular hygiene maintenance. Unlike vegetated rain gardens (bioretention cells), fountains cannot infiltrate stormwater runoff.',
            sources: [
                {
                    title: 'Beating the Heat: A Sustainable Cooling Handbook for Cities',
                    org: 'United Nations Environment Programme (UNEP)',
                    year: '2021',
                    url: 'https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities'
                },
                {
                    title: 'Green Infrastructure: Reduce Urban Heat Islands',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/green-infrastructure/reduce-heat-islands'
                },
                {
                    title: 'Soak Up the Rain: Rain Gardens (Contrast with Fountains)',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-rain-gardens'
                }
            ]
        },
        tr: {
            title: 'Serinletici Çeşmeler ve Yaya Mikroiklimleri',
            unlockHint: 'Bir kaldırıma veya parka ilk Serinletici Çeşmenizi yerleştirin.',
            whatItDoes: 'Serinletici Çeşmeler yayalara yerel serinleme sağlar (ve Sıcak Hava Dalgası serinletme birimlerine sayılır). Kritik ayrım: Serinletici Çeşme su kullanan buharlaşmalı bir serinletme öğesidir—bitkili bir yağmur bahçesi DEĞİLDİR—bu yüzden her çeşme bileşik Su Güvenliği göstergesini 4 puan düşürür ve ani selleri önlemez.',
            howItWorks: 'Püskürtmeli ve su fıskiyeli çeşmeler çevredeki havayı buharlaşmalı soğutma ile serinletir: ince su damlacıkları buharlaşırken çevre havadan ısı enerjisi çeker. Su kullanmadan güneş ışığını kesen Gölgelik Tentelerden farklı olarak serinletici çeşmeler sürekli su akışına ve düşük/orta neme bağlıdır.',
            scaleOfImpact: 'Serinletici çeşmeler yalnızca yaya mikro ölçeğinde—bir meydanın, kaldırımın veya bankın birkaç metre çevresinde—etki gösterir. Tek başlarına şehir genelindeki ortam hava sıcaklığını anlamlı biçimde düşürmezler; asıl değerleri yayalara yerel rahatlama sağlamaktır.',
            limitations: 'Buharlaşmalı çeşmeler şebeke suyu tüketir (kuraklıkta açık bir ödünleşim yaratır), buharlaşmanın yavaşladığı nemli kıyı havasında serinletme verimini kaybeder ve düzenli hijyen bakımı gerektirir. Bitkili yağmur bahçelerinin (biyolojik tutma havuzlarının) aksine çeşmeler yağmur akışını toprağa sızdırmaz.',
            sources: [
                {
                    title: 'Beating the Heat: A Sustainable Cooling Handbook for Cities',
                    org: 'Birleşmiş Milletler Çevre Programı (UNEP)',
                    year: '2021',
                    url: 'https://www.unep.org/resources/report/beating-heat-sustainable-cooling-handbook-cities'
                },
                {
                    title: 'Green Infrastructure: Reduce Urban Heat Islands',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/green-infrastructure/reduce-heat-islands'
                },
                {
                    title: 'Soak Up the Rain: Rain Gardens (Contrast with Fountains)',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/soakuptherain/soak-rain-rain-gardens'
                }
            ]
        }
    },
    {
        id: 'solar_roofs',
        icon: '☀️',
        category: 'energy',
        unlockRule: { type: 'placedItem', itemIds: ['solarRoof'] },
        en: {
            title: 'Rooftop Solar: Clean Power vs. Outdoor Air',
            unlockHint: 'Install your first Rooftop Solar array on a building.',
            whatItDoes: 'Rooftop Solar strongly boosts Clean Energy and delivers the largest single Carbon Footprint score reduction in the game. It does NOT directly reduce outdoor ambient air temperature or neighborhood localHeat.',
            howItWorks: 'Photovoltaic (PV) solar panels convert sunlight directly into clean electricity, displacing fossil-fuel power generation and helping supply summer cooling loads without burning coal or gas. Panels also shade the roof deck underneath, reducing heat entering top-floor rooms.',
            scaleOfImpact: 'Electricity generation and emissions displacement act at the building and citywide grid scale. Outdoors, however, dark silicon panels convert roughly 15–22% of sunlight into electricity and release much of the rest as sensible heat into the air above the roof.',
            limitations: 'A 2024 Nature Cities study found that high citywide rooftop PV coverage can slightly warm daytime near-surface urban air (while modestly cooling at night) unless paired with cool or vegetated roofs ("bio-solar roofs"). Solar output also drops at night and on cloudy days, requiring grid storage, demand flexibility, and mindful panel recycling.',
            sources: [
                {
                    title: 'Rooftop photovoltaic solar panels warm up and cool down cities',
                    org: 'Khan, A., Anand, P., Garshasbi, S., Santamouris, M., et al. (Nature Cities, 1, 780–790)',
                    year: '2024',
                    url: 'https://doi.org/10.1038/s44284-024-00137-2'
                },
                {
                    title: 'Climate Change 2022: Mitigation of Climate Change — Chapter 8: Urban Systems and Other Settlements',
                    org: 'IPCC Working Group III (AR6)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-8/'
                }
            ]
        },
        tr: {
            title: 'Çatı Güneş Panelleri: Temiz Güç ve Dış Hava Ayrımı',
            unlockHint: 'Bir binaya ilk Çatı Güneş Paneli kurulumunuzu yapın.',
            whatItDoes: 'Çatı Güneş Panelleri oyunda Temiz Enerjiyi güçlü biçimde artırır ve tek başına en yüksek Karbon Ayak İzi puan düşüşünü sağlar. Buna karşılık dış ortam hava sıcaklığını veya yerel mahalle ısısını doğrudan düşürmez.',
            howItWorks: 'Fotovoltaik (PV) güneş panelleri güneş ışığını doğrudan temiz elektriğe dönüştürerek fosil yakıtlı elektrik üretimini ikame eder ve yazın artan soğutma elektriği talebini karbon salmadan karşılamaya yardımcı olur. Paneller ayrıca altındaki çatı yüzeyini gölgeleyerek iç mekâna giren ısıyı azaltır.',
            scaleOfImpact: 'Elektrik üretimi ve emisyon azaltımı bina ve şehir şebekesi ölçeğinde etki gösterir. Dış ortamda ise koyu renkli silikon paneller güneş enerjisinin yaklaşık %15–22\'sini elektriğe çevirir, geri kalanın önemli kısmını çatı üzerindeki havaya duyulur ısı olarak bırakır.',
            limitations: '2024 tarihli bir Nature Cities araştırması, serin veya yeşil çatılarla ("biyo-solar çatı") eşleştirilmediğinde yoğun çatı güneş paneli örtüsünün gündüz yakın yüzey kent havasını hafifçe ısıtabileceğini (geceleri ise sınırlı biçimde serinletebildiğini) göstermiştir. Ayrıca güneş üretimi gece ve bulutlu havalarda düşer; şebeke depolama, talep yönetimi ve panel geri dönüşümü gerekir.',
            sources: [
                {
                    title: 'Rooftop photovoltaic solar panels warm up and cool down cities',
                    org: 'Khan, A., Anand, P., Garshasbi, S., Santamouris, M., vd. (Nature Cities, 1, 780–790)',
                    year: '2024',
                    url: 'https://doi.org/10.1038/s44284-024-00137-2'
                },
                {
                    title: 'Climate Change 2022: Mitigation of Climate Change — Chapter 8: Urban Systems and Other Settlements',
                    org: 'IPCC Çalışma Grubu III (AR6)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-8/'
                }
            ]
        }
    },
    {
        id: 'drought_vegetation',
        icon: '🌵',
        category: 'water',
        unlockRule: { type: 'placedItem', itemIds: ['droughtGreen'] },
        en: {
            title: 'Drought-Tolerant Rooftop Vegetation',
            unlockHint: 'Install Drought-Resistant Greens on a building rooftop.',
            whatItDoes: 'Drought-Resistant Greens represent low-water rooftop plantings (such as sedums and Mediterranean xeriscape species). In the game they improve Water Security, help prepare for Water Crisis events, and provide moderate local rooftop cooling.',
            howItWorks: 'Extensive drought-tolerant green roofs use shallow, lightweight growing media planted with succulents, native grasses, and hardy herbs adapted to hot, dry summers. These plants conserve moisture with waxy leaves or dormant cycles, reducing irrigation needs compared with conventional lawns or thirsty ornamental roofs.',
            scaleOfImpact: 'They protect individual rooftops from extreme surface heating and capture light-to-moderate rain while requiring minimal municipal irrigation. Across dry neighborhoods, low-water landscaping frees up scarce water supplies for essential human uses.',
            limitations: 'Because drought-tolerant plants transpire less water to survive dry heat, they provide weaker evaporative air cooling than lush deep-substrate green roofs or mature shade trees. They also still require initial establishment watering and careful selection of non-invasive local species.',
            sources: [
                {
                    title: 'WaterSense Outdoors (Water-Efficient & Drought-Tolerant Plants)',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/watersense/outdoors'
                },
                {
                    title: 'Using Green Roofs to Reduce Heat Islands (Extensive Low-Maintenance Vegetated Roofs)',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands'
                },
                {
                    title: 'What is Drought? — Drought Impacts and Preparedness',
                    org: 'NOAA / National Integrated Drought Information System (NIDIS)',
                    url: 'https://www.drought.gov/what-is-drought'
                }
            ]
        },
        tr: {
            title: 'Kuraklığa Dayanıklı Çatı Bitki Örtüsü',
            unlockHint: 'Bir bina çatısına Kuraklığa Dayanıklı Yeşil yerleştirin.',
            whatItDoes: 'Kuraklığa Dayanıklı Yeşil, az su isteyen çatı bitkilendirmesini (sedum ve kurakçıl Akdeniz türleri gibi) temsil eder. Oyunda Su Güvenliğini artırır, Su Krizi hazırlığına katkı sunar ve ölçülü yerel çatı serinlemesi sağlar.',
            howItWorks: 'Hafif kurakçıl yeşil çatılar; sığ ve hafif toprak katmanında sıcak, kurak yazlara uyum sağlamış sukulentler, yerel otlar ve dayanıklı bitkiler kullanır. Bu bitkiler mumsu yaprakları veya uyku döngüleriyle suyu korur ve klasik çimlere kıyasla çok daha az sulama ister.',
            scaleOfImpact: 'Bireysel çatı yüzeylerini aşırı ısınmadan korur, hafif ve orta yağışları tutar ve çok düşük şebeke suyu gerektirir. Kurak mahallelerde az su isteyen bitkilendirme, kıt su kaynaklarının temel insan ihtiyaçları için korunmasına destek olur.',
            limitations: 'Kuraklığa dayanıklı bitkiler kuru sıcakta hayatta kalmak için daha az terlediğinden, derin topraklı gür yeşil çatılara veya yetişkin gölge ağaçlarına göre daha düşük buharlaşmalı serinletme sunar. Ayrıca ilk tutunma döneminde sulama ve istilacı olmayan yerel tür seçimi gerektirir.',
            sources: [
                {
                    title: 'WaterSense Outdoors (Water-Efficient & Drought-Tolerant Plants)',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/watersense/outdoors'
                },
                {
                    title: 'Using Green Roofs to Reduce Heat Islands (Extensive Low-Maintenance Vegetated Roofs)',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/heatislands/using-green-roofs-reduce-heat-islands'
                },
                {
                    title: 'What is Drought? — Drought Impacts and Preparedness',
                    org: 'NOAA / Ulusal Bütünleşik Kuraklık Bilgi Sistemi (NIDIS)',
                    url: 'https://www.drought.gov/what-is-drought'
                }
            ]
        }
    },
    {
        id: 'bike_lanes',
        icon: '🚲',
        category: 'mobility',
        unlockRule: { type: 'placedItem', itemIds: ['bikeLane'] },
        en: {
            title: 'Bike Lanes & Low-Carbon Mobility',
            unlockHint: 'Paint your first Bike Lane segment on a road.',
            whatItDoes: 'Bike Lanes reduce the city\'s Carbon Footprint score, add a small Clean Energy mobility bonus, and help Deniz deliver safely by bicycle. Note: Carbon Footprint in this game is a relative 0–100 educational score, NOT measured tonnes of CO₂e or a full life-cycle assessment (LCA).',
            howItWorks: 'Protected, continuous cycling lanes follow the IPCC "Avoid–Shift–Improve" transport framework by shifting short urban car trips to zero-tailpipe active mobility. Fewer combustion vehicles also cut local air pollution (NO₂ and particulate matter) and vehicle waste heat on busy streets.',
            scaleOfImpact: 'Safety improves immediately along connected road corridors; citywide emissions reductions grow as bike lanes link homes, schools, jobs, and transit stops into a complete network rather than disconnected painted strips.',
            limitations: 'Painted lanes without physical separation feel unsafe near fast traffic, and cycling becomes hazardous during extreme 40°C+ heatwaves without shaded routes and water stops. Real-world emissions savings depend on how many car trips are actually replaced (not walking trips) and on city geography.',
            sources: [
                {
                    title: 'Climate Change 2022: Mitigation of Climate Change — Chapter 10: Transport',
                    org: 'IPCC Working Group III (AR6)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/'
                },
                {
                    title: 'Transportation, Air Pollution, and Climate Change',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/transportation-air-pollution-and-climate-change'
                }
            ]
        },
        tr: {
            title: 'Bisiklet Yolları ve Düşük Karbonlu Ulaşım',
            unlockHint: 'Bir yola ilk Bisiklet Yolu parçasını çizin.',
            whatItDoes: 'Bisiklet Yolları şehrin Karbon Ayak İzi puanını düşürür, Temiz Enerji göstergesine küçük bir ulaşım katkısı ekler ve Deniz\'in bisikletle güvenli teslimat yapmasını sağlar. Not: Oyundaki Karbon Ayak İzi ölçülü ton CO₂e veya tam yaşam döngüsü analizi değil, 0–100 arası göreceli bir eğitim puanıdır.',
            howItWorks: 'Güvenli ve kesintisiz bisiklet şeritleri, IPCC\'nin "Kaçın–Kaydır–İyileştir" ulaşım yaklaşımı doğrultusunda kısa mesafeli otomobil yolculuklarını sıfır egzoz emisyonlu aktif ulaşıma kaydırır. Daha az içten yanmalı araç, yoğun sokaklarda yerel hava kirliliğini ve motor atık ısısını da azaltır.',
            scaleOfImpact: 'Güvenlik artışı bağlantılı yol koridorlarında hemen hissedilir; şehir genelindeki emisyon azaltımı ise kopuk boyalı şeritler yerine evleri, okulları, iş yerlerini ve durakları birbirine bağlayan bütüncül bir ağ kurulduğunda büyür.',
            limitations: 'Fiziksel ayrımı olmayan şeritler hızlı trafikte güvensiz kalabilir ve 40°C üzerindeki aşırı sıcak hava dalgalarında gölgeli rotalar olmadan bisiklet sürmek risklidir. Gerçek emisyon kazancı, bisikletin yürüyüş yerine otomobil yolculuklarının ne kadarını ikame ettiğine ve şehir topoğrafyasına bağlıdır.',
            sources: [
                {
                    title: 'Climate Change 2022: Mitigation of Climate Change — Chapter 10: Transport',
                    org: 'IPCC Çalışma Grubu III (AR6)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/'
                },
                {
                    title: 'Transportation, Air Pollution, and Climate Change',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/transportation-air-pollution-and-climate-change'
                }
            ]
        }
    },
    {
        id: 'public_transport',
        icon: '🚏',
        category: 'mobility',
        unlockRule: { type: 'placedOrMission', itemIds: ['busStop'], missionKeys: ['meryemHelp', 'denizHelp'] },
        en: {
            title: 'Public Transport, Mobility & Urban Emissions',
            unlockHint: 'Add a Bus Stop (2016) or complete Meryem Nine\'s or Deniz\'s mission.',
            whatItDoes: 'Adding Bus Stops in 2016 expands Line 42\'s functional transit route, reduces the city\'s relative Carbon Footprint score, and enables older residents like Meryem Nine to reach essential services such as the hospital independently.',
            howItWorks: 'High-occupancy public transit moves far more people per unit of road space and energy than private cars. Accessible bus stops shorten walking distances in extreme heat, connecting vulnerable residents to healthcare, schools, and cooling centers.',
            scaleOfImpact: 'Each new stop directly improves accessibility within walking distance (~300–500 m) of its neighborhood while contributing to district-wide reductions in private vehicle kilometers traveled and traffic congestion.',
            limitations: 'Public transport emissions savings depend heavily on ridership, service frequency, and whether buses are electric or diesel. Moreover, unshaded bus stops can become heat traps in summer—so transit expansion works best when paired with shade trees, awnings, and clean-energy electrification.',
            sources: [
                {
                    title: 'Climate Change 2022: Mitigation of Climate Change — Chapter 10: Transport',
                    org: 'IPCC Working Group III (AR6)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/'
                },
                {
                    title: 'Greenhouse Gas Emissions from a Typical Passenger Vehicle',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/greenvehicles/greenhouse-gas-emissions-typical-passenger-vehicle'
                },
                {
                    title: 'Chapter 6: Cities, Settlements and Key Infrastructure (IPCC AR6 WGII)',
                    org: 'Dodman, D., Hayward, B., Pelling, M., et al. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/'
                }
            ]
        },
        tr: {
            title: 'Toplu Taşıma, Erişilebilirlik ve Kentsel Emisyonlar',
            unlockHint: 'Bir Otobüs Durağı ekleyin (2016) veya Meryem Nine / Deniz görevini tamamlayın.',
            whatItDoes: '2016\'da yeni Otobüs Durakları eklemek Hat 42\'nin işlevsel güzergâhını genişletir, şehrin göreceli Karbon Ayak İzi puanını düşürür ve Meryem Nine gibi yaşlı sakinlerin hastaneye bağımsızca ulaşmasını sağlar.',
            howItWorks: 'Yüksek kapasiteli toplu taşıma, birim yol alanı ve enerji başına özel otomobillere göre çok daha fazla yolcu taşır. Erişilebilir duraklar aşırı sıcakta yürüme mesafesini kısaltarak kırılgan sakinleri sağlık, eğitim ve serinleme merkezlerine bağlar.',
            scaleOfImpact: 'Her yeni durak çevresindeki yürüme mesafesinde (yaklaşık 300–500 m) erişilebilirliği anında iyileştirirken, ilçe genelinde özel araç kullanımını ve trafik yoğunluğunu azaltmaya katkı verir.',
            limitations: 'Toplu taşımanın emisyon kazancı yolcu doluluğuna, sefer sıklığına ve otobüslerin elektrikli mi yoksa dizel mi olduğuna büyük ölçüde bağlıdır. Ayrıca gölgesiz duraklar yazın ısı tuzağına dönüşebilir; bu yüzden toplu taşıma ağaçlar, tenteler ve temiz enerjiyle birlikte planlanmalıdır.',
            sources: [
                {
                    title: 'Climate Change 2022: Mitigation of Climate Change — Chapter 10: Transport',
                    org: 'IPCC Çalışma Grubu III (AR6)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg3/chapter/chapter-10/'
                },
                {
                    title: 'Greenhouse Gas Emissions from a Typical Passenger Vehicle',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/greenvehicles/greenhouse-gas-emissions-typical-passenger-vehicle'
                },
                {
                    title: 'Chapter 6: Cities, Settlements and Key Infrastructure (IPCC AR6 WGII)',
                    org: 'Dodman, D., Hayward, B., Pelling, M., vd. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/'
                }
            ]
        }
    },
    {
        id: 'urban_heat_island',
        icon: '🌡️',
        category: 'climate',
        unlockRule: { type: 'dashboardOrEvent', eventIds: ['heatwave'] },
        en: {
            title: 'Urban Heat Island & Nighttime Heat Retention',
            unlockHint: 'Open the Climate Dashboard or encounter the Heatwave alert.',
            whatItDoes: 'The Climate Dashboard and 9-zone Heat Map track neighborhood Urban Heat Risk and show how concrete blocks stay hotter than parks—especially at night, when paved high-UHI cities cool far less than green cities. Important: The 2016–2026 jump (34°C to 38°C base, 42°C midday) is a designed Mediterranean heatwave + Urban Heat Island scenario, NOT +4°C of actual global warming in ten years.',
            howItWorks: 'Dark asphalt, roofs, and concrete walls absorb solar energy all day and release it slowly after sunset as thermal radiation. Dense urban geometry traps heat, while air conditioners and vehicles add waste heat. This Urban Heat Island (UHI) effect compounds regional heatwaves and keeps nighttime minimum temperatures elevated.',
            scaleOfImpact: 'Temperature varies sharply block by block—parks can be noticeably cooler than nearby parking lots and dense apartment blocks—while regional heatwaves elevate the entire city simultaneously. Local cooling upgrades protect their neighborhood first; broad greening across blocks is needed to ease citywide nighttime heat.',
            limitations: 'Urban cooling measures can reduce UHI intensity, but they cannot stop global climate change on their own or eliminate extreme regional heatwaves. Nighttime cooling also depends strongly on wind, coastal humidity, building materials, and regional weather patterns that a simplified city model cannot capture completely.',
            sources: [
                {
                    title: 'Cross-Chapter Paper 4: Mediterranean Region (IPCC AR6 WGII)',
                    org: 'Ali, E., Cramer, W., Carnicer, J., et al. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/ccp4/'
                },
                {
                    title: 'Chapter 6: Cities, Settlements and Key Infrastructure (IPCC AR6 WGII)',
                    org: 'Dodman, D., Hayward, B., Pelling, M., et al. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/'
                },
                {
                    title: 'Extreme Heat',
                    org: 'World Meteorological Organization (WMO)',
                    url: 'https://wmo.int/themes/extreme-heat'
                }
            ]
        },
        tr: {
            title: 'Kentsel Isı Adası ve Gece Isı Tutulumu',
            unlockHint: 'İklim Panelini açın veya Sıcak Hava Dalgası uyarısıyla karşılaşın.',
            whatItDoes: 'İklim Paneli ve 9 bölgeli Isı Haritası, mahalle bazlı Kentsel Isı Riskini izler ve beton blokların parklardan—özellikle geceleri—nasıl daha sıcak kaldığını gösterir. Önemli: 2016–2026 geçişi (34°C\'den 38°C baz, 42°C öğle zirvesi) 10 yılda 4°C gerçek küresel ısınma değil, tasarlanmış bir Akdeniz sıcak hava dalgası ve Kentsel Isı Adası senaryosudur.',
            howItWorks: 'Koyu asfalt, çatılar ve beton duvarlar gün boyu güneş enerjisini emer ve gün batımından sonra ısıl ışınım olarak yavaşça geri salar. Sıkışık yapılaşma ısıyı hapsederken klimalar ve araçlar atık ısı ekler. Bu Kentsel Isı Adası (UHI) etkisi bölgesel sıcak hava dalgalarını şiddetlendirir ve gece sıcaklıklarının düşmesini engeller.',
            scaleOfImpact: 'Sıcaklık bloktan bloğa keskin biçimde değişir: parklar yakındaki otoparklardan ve yoğun apartmanlardan belirgin ölçüde serin olabilir; bölgesel sıcak hava dalgaları ise tüm şehri aynı anda yükseltir. Yerel serinletme önce kendi mahallesini korur; şehir genelinde gece ısısını hafifletmek için çoklu bloklarda yeşillendirme gerekir.',
            limitations: 'Kentsel serinletme önlemleri ısı adası şiddetini azaltabilir ancak tek başına küresel iklim değişikliğini durduramaz veya aşırı bölgesel sıcak hava dalgalarını tamamen ortadan kaldıramaz. Gece soğuması ayrıca basitleştirilmiş bir şehir modelinin tam yakalayamayacağı rüzgâr, kıyı nemi ve bölgesel hava sistemlerine bağlıdır.',
            sources: [
                {
                    title: 'Cross-Chapter Paper 4: Mediterranean Region (IPCC AR6 WGII)',
                    org: 'Ali, E., Cramer, W., Carnicer, J., vd. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/ccp4/'
                },
                {
                    title: 'Chapter 6: Cities, Settlements and Key Infrastructure (IPCC AR6 WGII)',
                    org: 'Dodman, D., Hayward, B., Pelling, M., vd. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/'
                },
                {
                    title: 'Extreme Heat',
                    org: 'Dünya Meteoroloji Örgütü (WMO)',
                    url: 'https://wmo.int/themes/extreme-heat'
                }
            ]
        }
    },
    {
        id: 'stormwater_vs_supply',
        icon: '💧',
        category: 'water',
        unlockRule: { type: 'eventOrMission', eventIds: ['waterCrisis', 'flashFlood'], missionKeys: ['hasanHelp', 'zeynepHelp'] },
        en: {
            title: 'Stormwater Retention vs. Water Supply',
            unlockHint: 'Encounter Water Crisis or Flash Flood, or complete Hasan\'s or Zeynep\'s mission.',
            whatItDoes: 'Water Security in this game is a composite urban water-resilience and stormwater-retention index—NOT a pure drinking-water supply measurement. That is why green roofs, permeable pavement, and mature trees raise Water Security (stormwater capture/infiltration), rainwater collectors and water-saving devices boost drought readiness, and water-using Cooling Fountains lower it.',
            howItWorks: 'Cities face two opposite water hazards: flash floods (intense rain overwhelming sealed streets and drains within hours) and droughts (prolonged deficits in rainfall, soil moisture, and reservoirs). Green roofs, trees, and permeable surfaces slow and infiltrate storm runoff ("sponge city" retention), whereas water conservation, leak control, and storage protect supply during dry spells.',
            scaleOfImpact: 'Stormwater interventions act immediately at street and neighborhood drainage catchments (such as Hasan\'s commercial block), while water-supply security spans household conservation, district cisterns (Zeynep\'s block), and regional watersheds.',
            limitations: 'Because stormwater retention and potable drinking-water supply are different physical systems, building only green roofs or permeable roads will NOT guarantee tap water during a severe drought, and water-saving faucets will NOT stop a flash flood. Combining both strategies—and remembering that fountains consume water—is essential.',
            sources: [
                {
                    title: 'Water Security and the Global Water Agenda',
                    org: 'UN-Water Task Force on Water Security',
                    year: '2013',
                    url: 'https://www.unwater.org/publications/water-security-and-global-water-agenda'
                },
                {
                    title: 'Green Infrastructure: Mitigate Flooding',
                    org: 'U.S. Environmental Protection Agency (EPA)',
                    url: 'https://www.epa.gov/green-infrastructure/mitigate-flooding'
                },
                {
                    title: 'Flood Safety Tips and Resources (Flash Floods)',
                    org: 'NOAA / National Weather Service (NWS)',
                    url: 'https://www.weather.gov/safety/flood'
                },
                {
                    title: 'What is Drought?',
                    org: 'NOAA / National Integrated Drought Information System (NIDIS)',
                    url: 'https://www.drought.gov/what-is-drought'
                }
            ]
        },
        tr: {
            title: 'Yağmur Suyu Tutma ve Su Arzı Ayrımı',
            unlockHint: 'Su Krizi veya Ani Sel ile karşılaşın ya da Hasan / Zeynep görevini tamamlayın.',
            whatItDoes: 'Bu oyundaki Su Güvenliği saf bir içme suyu arzı ölçümü DEĞİL, bileşik bir kentsel su direnci ve yağmur suyu tutma endeksidir. Bu nedenle yeşil çatılar, geçirgen zemin ve yetişkin ağaçlar Su Güvenliğini artırır (yağmur tutma/sızdırma); toplayıcılar ve tasarruf cihazları kuraklık hazırlığını güçlendirir; su tüketen Serinletici Çeşmeler ise puanı düşürür.',
            howItWorks: 'Şehirler birbirine zıt iki su tehlikesiyle karşılaşır: ani seller (saatler içinde geçirimsiz sokak ve kanalları aşan şiddetli yağışlar) ve kuraklıklar (yağış, toprak nemi ve barajlarda uzun süreli açıklar). Yeşil çatılar, ağaçlar ve geçirgen yüzeyler akışı yavaşlatıp toprağa geçirirken; tasarruf, kaçak önleme ve depolama kurak dönemlerde su arzını korur.',
            scaleOfImpact: 'Yağmur suyu önlemleri doğrudan sokak ve mahalle drenaj havzasında (örneğin Hasan\'ın ticaret bloğu) etki gösterir; su arzı güvenliği ise hane tasarrufu, mahalle depoları (Zeynep\'in bloğu) ve bölgesel su havzaları ölçeğine yayılır.',
            limitations: 'Yağmur suyu tutma ile içme suyu arzı farklı fiziksel sistemler olduğundan, yalnızca yeşil çatı veya geçirgen yol yapmak şiddetli bir kuraklıkta musluk suyunu garanti etmez; su tasarrufu muslukları da ani seli durdurmaz. Her iki yaklaşımı birleştirmek ve çeşmelerin su tükettiğini gözetmek şarttır.',
            sources: [
                {
                    title: 'Water Security and the Global Water Agenda',
                    org: 'UN-Water Su Güvenliği Görev Gücü',
                    year: '2013',
                    url: 'https://www.unwater.org/publications/water-security-and-global-water-agenda'
                },
                {
                    title: 'Green Infrastructure: Mitigate Flooding',
                    org: 'ABD Çevre Koruma Ajansı (U.S. EPA)',
                    url: 'https://www.epa.gov/green-infrastructure/mitigate-flooding'
                },
                {
                    title: 'Flood Safety Tips and Resources (Flash Floods)',
                    org: 'NOAA / Ulusal Hava Durumu Servisi (NWS)',
                    url: 'https://www.weather.gov/safety/flood'
                },
                {
                    title: 'What is Drought?',
                    org: 'NOAA / Ulusal Bütünleşik Kuraklık Bilgi Sistemi (NIDIS)',
                    url: 'https://www.drought.gov/what-is-drought'
                }
            ]
        }
    },
    {
        id: 'adaptation_equity',
        icon: '🤝',
        category: 'climate',
        unlockRule: { type: 'anyMissionOr2026' },
        en: {
            title: 'Combined Adaptation, Equity & Limits',
            unlockHint: 'Complete any resident mission or travel to 2026 via Time Machine.',
            whatItDoes: 'Winning in 2026 requires meeting all six readiness goals simultaneously: limiting severe disaster damage, completing resident missions, reducing Urban Heat Risk, securing Water Security, building Clean Energy, and maintaining Baseline Wellbeing—while Climate Equity tracks how evenly upgrades reach all 9 city neighborhoods.',
            howItWorks: 'Climate resilience combines mitigation (cutting greenhouse-gas emissions through solar power, transit, and cycling) with adaptation (reducing harm from heatwaves, floods, and droughts through shade, green infrastructure, and water systems). Equitable planning prioritizes residents most exposed to climate risk—older adults, children, outdoor workers, and dense low-greenery blocks.',
            scaleOfImpact: 'Individual projects help specific residents and blocks, but systemic urban resilience emerges only when energy, water, mobility, and greening reinforce one another across every neighborhood—including peripheral blocks like the southern substation and cooling center.',
            limitations: 'No single technology or policy can solve climate risk alone: solar roofs without cooling still leave streets dangerously hot, and greening without clean energy fails to cut emissions. Real-world urban adaptation also faces budget limits, land-use trade-offs, and governance barriers, and even well-adapted cities face hard limits if global emissions continue rising.',
            sources: [
                {
                    title: 'Heat and health (Fact Sheet)',
                    org: 'World Health Organization (WHO)',
                    url: 'https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health'
                },
                {
                    title: 'Chapter 6: Cities, Settlements and Key Infrastructure (IPCC AR6 WGII)',
                    org: 'Dodman, D., Hayward, B., Pelling, M., et al. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/'
                },
                {
                    title: 'Mitigation and Adaptation',
                    org: 'NASA Science',
                    url: 'https://science.nasa.gov/climate-change/adaptation-mitigation/'
                }
            ]
        },
        tr: {
            title: 'Bütüncül Uyum, Eşitlik ve Tekil Çözümlerin Sınırları',
            unlockHint: 'Herhangi bir mahalle sakini görevini tamamlayın veya Zaman Makinesi ile 2026\'ya gidin.',
            whatItDoes: '2026\'da zafer kazanmak 6 hazırlık hedefini aynı anda karşılamayı gerektirir: ağır hasarı sınırlamak, sakin görevlerini tamamlamak, Kentsel Isı Riskini düşürmek, Su Güvenliğini sağlamak, Temiz Enerji kurmak ve Temel Refahı korumak. İklim Eşitliği ise yatırımların 9 mahallenin tamamına ne kadar dengeli yayıldığını izler.',
            howItWorks: 'İklim direnci, azaltım (güneş enerjisi, toplu taşıma ve bisikletle sera gazı emisyonlarını düşürmek) ile uyumu (gölge, yeşil altyapı ve su sistemleriyle sıcak dalga, sel ve kuraklık zararını azaltmak) birleştirir. Eşitlikçi planlama yaşlılar, çocuklar, açık alan çalışanları ve yeşili az yoğun mahalleler gibi en kırılgan gruplara öncelik verir.',
            scaleOfImpact: 'Tekil projeler belirli sakinlere ve bloklara yardımcı olur; ancak sistemik kentsel direnç yalnızca enerji, su, ulaşım ve yeşillendirme çözümleri güneydeki trafo merkezi ve serinleme merkezi dâhil tüm mahallelerde birbirini desteklediğinde ortaya çıkar.',
            limitations: 'Hiçbir tek teknoloji veya politika iklim riskini tek başına çözemez: serinletme olmadan güneş panelleri sokakları tehlikeli biçimde sıcak bırakır; temiz enerji olmadan yeşillendirme emisyonları yeterince düşürmez. Gerçek dünyada bütçe, alan ve yönetim kısıtları vardır; küresel emisyonlar sürerse en dirençli şehirler bile uyum sınırlarıyla karşılaşır.',
            sources: [
                {
                    title: 'Heat and health (Fact Sheet)',
                    org: 'Dünya Sağlık Örgütü (WHO)',
                    url: 'https://www.who.int/news-room/fact-sheets/detail/climate-change-heat-and-health'
                },
                {
                    title: 'Chapter 6: Cities, Settlements and Key Infrastructure (IPCC AR6 WGII)',
                    org: 'Dodman, D., Hayward, B., Pelling, M., vd. (IPCC)',
                    year: '2022',
                    url: 'https://www.ipcc.ch/report/ar6/wg2/chapter/chapter-6/'
                },
                {
                    title: 'Mitigation and Adaptation',
                    org: 'NASA Science',
                    url: 'https://science.nasa.gov/climate-change/adaptation-mitigation/'
                }
            ]
        }
    }
];
