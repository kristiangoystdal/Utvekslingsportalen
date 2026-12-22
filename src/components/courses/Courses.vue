<template>
  <div>
    <h1 class="page-title">{{ $t("courses.pageHeader") }}</h1>
    <p class="page-summary">
      {{ $t("courses.info") }}
    </p>
    <br />
  </div>
  <!-- <br /> -->

  <div class="search-summary" :style="{ visibility: coursetableLoading ? 'hidden' : 'visible' }">
    {{ $t("courses.searchInfo", {
      groups: totalSearchGroups.toLocaleString(numberLocale),
      groupWord,
      exchanges: totalSearchedCourses.toLocaleString(numberLocale),
      exchangeWord
    }) }}
  </div>

  <!-- Search Field -->
  <div class="search-wrap">
    <v-text-field v-model="courseSearch" :label="$t('courses.search')" prepend-inner-icon="mdi-magnify" clearable
      variant="solo" density="comfortable" rounded="xl" hide-details single-line @blur="updateSearchQuery"
      class="search-field" />
  </div>

  <!-- University Chips -->
  <div class="mt-4 filter-pills" role="group" :aria-label="$t('database.homeUniversity')">
    <button v-for="university in homeUniversities" :key="university" type="button" class="filter-pill"
      :class="{ active: selectedUniversity === university }" :aria-pressed="selectedUniversity === university"
      :title="university" @click="toggleChip(university)">
      {{ shortUniversity(university) }}
    </button>
  </div>
  <br />
  <!-- Data Table -->
  <div v-if="!isMobile">
    <v-data-table v-model:expanded="expanded" :headers="translatedHeaders" :items="filteredCourseList" item-value="id"
      show-expand class="main-table dense-table" id="main-table-width" :search="courseSearch"
      :sort-by="[{ key: 'count', order: 'desc' }]"
      :custom-filter="rowSearchFilter" :items-per-page-text="this.$t('courses.pageText')"
      :items-per-page-options="[10, 25, 50, 100]" :loading="coursetableLoading">

      <template v-slot:item.homeUniversity="{ item }">
        <span :title="item.homeUniversity">{{ shortUniversity(item.homeUniversity) }}</span>
      </template>

      <!-- Expand button with an accessible name -->
      <template v-slot:item.data-table-expand="{ internalItem, isExpanded, toggleExpand }">
        <v-btn :icon="isExpanded(internalItem) ? 'mdi-chevron-up' : 'mdi-chevron-down'" variant="text"
          size="small" :aria-expanded="isExpanded(internalItem)"
          :aria-label="isExpanded(internalItem) ? $t('actions.hideDetails') : $t('actions.showDetails')"
          @click.stop="toggleExpand(internalItem)" />
      </template>

      <template v-slot:loading>
        <v-skeleton-loader type="table-row@10"></v-skeleton-loader>
      </template>

      <template v-slot:expanded-row="{ columns, item }">
        <tr>
          <td :colspan="columns.length" id="coursesStyle">
            <div>
              <br />
              <v-data-table-virtual v-if="
                item.courses
              " :headers="translatedHeadersCourses" :items="item.courses" item-value="name" dense
                class="virtual-table">
                <template v-slot:item.comment="{ item }">
                  <v-icon v-if="item.comments && item.comments.trim() !== ''" small class="mr-2"
                    @click="showComments(item)">
                    mdi-comment
                  </v-icon>
                  <v-icon v-else small class="mr-2"> mdi-comment-off </v-icon>
                </template>
                <template v-slot:item.favorite="{ item }">
                  <v-icon v-if="!checkIfFavorite(item)" small class="mr-2" @click="toggleFavorite(item)">
                    mdi-heart-outline
                  </v-icon>
                  <v-icon v-else small class="mr-2" color="red" @click="toggleFavorite(item)">
                    mdi-heart
                  </v-icon>
                </template>
                <template v-slot:item.link="{ item }">
                  <v-icon small class="mr-2" @click="routeToExchange(item)">
                    mdi-airplane-search
                  </v-icon>
                </template>
                <template v-slot:item.experience="{ item }">
                  <router-link
                    v-if="item.exchangeID && experiencesByExchangeId[item.exchangeID]"
                    :to="`/erfaringer/${experiencesByExchangeId[item.exchangeID].id}`"
                    class="experience-icon-link"
                  >
                    <v-icon small>mdi-file-document-outline</v-icon>
                  </router-link>
                </template>
              </v-data-table-virtual>
              <br />
            </div>
          </td>
        </tr>
      </template>
    </v-data-table>
  </div>

  <div v-else>
    <v-data-table :headers="translatedMobileHeaders" v-model:expanded="expanded" :items="filteredCourseList"
      item-value="id" show-expand class="main-table fixed-table" id="main-table-width" :fixed-header="false"
      :style="{ width: '100%' }" item-class="custom-item-class" header-class="custom-header-class"
      :search="courseSearch" :items-per-page-text="this.$t('courses.pageText')"
      :items-per-page-options="[10, 25, 50, 100]" :loading="coursetableLoading"
      :sort-by="[{ key: 'count', order: 'desc' }]" :custom-filter="rowSearchFilter">

      <template v-slot:item.courseName="{ item }">
        <div>{{ item.courseName }}</div>
        <div class="mobile-row-meta">
          {{ shortUniversity(item.homeUniversity) }} · {{ item.count }} {{ item.count === 1 ? $t("courses.exchange_one") : $t("courses.exchange_other") }}
        </div>
      </template>

      <!-- Expand button with an accessible name -->
      <template v-slot:item.data-table-expand="{ internalItem, isExpanded, toggleExpand }">
        <v-btn :icon="isExpanded(internalItem) ? 'mdi-chevron-up' : 'mdi-chevron-down'" variant="text"
          size="small" :aria-expanded="isExpanded(internalItem)"
          :aria-label="isExpanded(internalItem) ? $t('actions.hideDetails') : $t('actions.showDetails')"
          @click.stop="toggleExpand(internalItem)" />
      </template>

      <template v-slot:loading>
        <v-skeleton-loader type="table-row@10"></v-skeleton-loader>
      </template>

      <template v-slot:item.country="{ item }">
        <div style="display: flex; align-items: center">
          <img :src="getFlagUrl(item.country)" alt="Flag" width="20" height="15" style="margin-left: 8px" />
        </div>
      </template>

      <template v-slot:expanded-row="{ columns, item }">
        <tr>
          <td :colspan="translatedMobileHeaders.length + 1">
            <div class="expanded-content">
              <div class="text-underline text-medium">
                {{ $t("courses.information") }}
              </div>

              <div v-for="(course, index) in item.courses" :key="index" class="course-block">

                <h3 class="text-bold" style="margin: 10px 0 5px 0">
                  {{ course.courseName }} ({{ course.courseCode }})
                </h3>

                <v-row no-gutters>
                  <v-col cols="8" style="margin-left: 5px; margin-right: 5vw;">
                    <v-row no-gutters>
                      <v-col cols="12">
                        <strong>{{ $t("database.university") }}:</strong> {{ course.university }}
                      </v-col>
                    </v-row>
                    <v-row no-gutters>
                      <v-col cols="6">
                        <strong>{{ $t("database.country") }}:</strong> {{ course.country }}
                      </v-col>
                      <v-col cols="6">
                        <strong>{{ $t("database.ECTSPoints") }}:</strong> {{ course.ECTSPoints }}
                      </v-col>
                    </v-row>
                  </v-col>

                  <v-col cols="1" style="margin: auto;">
                    <!-- <div style=" display: flex; flex-direction: column; align-items: center; gap: 8px"> -->
                    <v-icon v-if="course.comments && course.comments.trim() !== ''" small @click="showComments(course)">
                      mdi-comment
                    </v-icon>
                    <v-icon v-else small>mdi-comment-off</v-icon>
                    <!-- </div> -->
                  </v-col>
                  <v-col cols="1" style="margin: auto;">
                    <v-icon v-if="!checkIfFavorite(course)" small @click="toggleFavorite(course)">
                      mdi-heart-outline
                    </v-icon>
                    <v-icon v-else small color="red" @click="toggleFavorite(course)">
                      mdi-heart
                    </v-icon>
                  </v-col>
                  <v-col cols="1" style="margin: auto;">
                    <v-icon small class="mr-2" @click="routeToExchange(course)">
                      mdi-airplane-search
                    </v-icon>
                  </v-col>
                  <v-col v-if="course.exchangeID && experiencesByExchangeId[course.exchangeID]" cols="1" style="margin: auto;">
                    <router-link :to="`/erfaringer/${experiencesByExchangeId[course.exchangeID].id}`" class="experience-icon-link">
                      <v-icon small>mdi-file-document-outline</v-icon>
                    </router-link>
                  </v-col>
                </v-row>

                <v-divider v-if="index < item.courses.length - 1" style="margin: 10px 0"></v-divider>

              </div>
            </div>
          </td>
        </tr>

      </template>
    </v-data-table>
  </div>

  <!-- Comment Dialog -->
  <v-dialog v-model="commentDialog" max-width="500px" class="dialog">
    <v-card>
      <v-card-title>
        {{ $t("exchanges.courseComments") }} {{ currentCourseName }}
      </v-card-title>
      <v-card-text>{{ currentComments }}</v-card-text>
      <v-card-actions>
        <v-spacer></v-spacer>
        <v-btn class="btn btn-secondary" text @click="closeCommentDialog">
          {{ $t("actions.close") }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>

  <!-- Information Dialog -->
  <v-dialog v-model="informationDialog" max-width="500px" class="dialog">
    <v-card>
      <v-card-title>
        {{ $t("exchanges.courseInformation") }}
      </v-card-title>
      <v-card-text>
        <v-row no-gutters>
          <v-col cols="12" class="text-bold">
            {{ $t("database.institute") }}:
          </v-col>
          <v-col cols="12">
            {{ currentCourse.institute }}
          </v-col>
        </v-row>
        <v-row no-gutters style="margin-top: 5px">
          <v-col cols="12" class="text-bold">
            {{ $t("database.replacedCourseName") }}:
          </v-col>
          <v-col cols="12">
            {{ currentCourse.replacedCourseName }}
          </v-col>
        </v-row>
        <v-row no-gutters style="margin-top: 5px">
          <v-col cols="12" class="text-bold">
            {{ $t("database.replacedCourseCode") }}:
          </v-col>
          <v-col cols="12">
            {{ currentCourse.replacedCourseCode }}
          </v-col>
        </v-row>
        <v-row no-gutters style="margin-top: 5px">
          <v-col cols="12" class="text-bold">
            {{ $t("database.courseType") }}:
          </v-col>
          <v-col cols="12">
            {{ currentCourse.courseType }}
          </v-col>
        </v-row>
        <v-row no-gutters style="margin-top: 5px">
          <v-col cols="12" class="text-bold">
            {{ $t("database.comments") }}:
          </v-col>
          <v-col cols="12" v-if="currentCourse.comments">
            {{ currentCourse.comments }}
          </v-col>
          <v-col cols="12" v-else>
            {{ $t("exchanges.noComments") }}
          </v-col>
        </v-row>
      </v-card-text>
      <v-card-actions>
        <v-spacer></v-spacer>
        <v-btn class="btn btn-secondary" text @click="toggleInformationDialog">
          {{ $t("actions.close") }}
        </v-btn>
      </v-card-actions>
    </v-card>
  </v-dialog>
</template>

<script>
import { track } from "../../js/analytics.js";
import { db, auth } from "../../js/firebaseConfig.js";
import { set, get, child, ref as dbRef } from "firebase/database";
import countriesInformation from "../../data/countriesInformation.json";
import { toast } from "vue3-toastify";
import "vue3-toastify/dist/index.css";

import { getExchangesData } from "../../js/exchangesCache.js";
import { getCoursesData } from "../../js/coursesCache.js";
import { getExperiencesData } from "../../js/experiencesCache.js";
import { fuzzyMatch } from "../../js/fuzzyMatch.js";

export default {
  data() {
    return {
      countriesInfo: countriesInformation,
      showFilters: false,
      expanded: [],
      exchanges: {},
      courseList: [],
      filteredCourseList: [],
      commentDialog: false,
      currentComments: "",
      currentCourseName: "",
      screenWidth: window.innerWidth,
      informationDialog: false,
      currentCourse: null,
      favoriteCourses: [],
      courseSearch: "",
      homeUniversities: [],
      selectedUniversity: "",
      coursetableLoading: true,
      experiences: {},
    };
  },
  async created() {
    await Promise.all([
      this.fetchExchangeData(),
      this.loadFavoriteCourses(),
      this.loadExperiences(),
    ]);
  },
  mounted() {
    window.addEventListener("resize", this.updateScreenWidth);
    this.updateScreenWidth();
    this.checkRouterParams();
  },
  beforeUnmount() {
    window.removeEventListener("resize", this.updateScreenWidth);
  },
  watch: {
    locale(newLocale, oldLocale) {
      this.fetchExchangeData();
    },
  },
  computed: {
    isMobile() {
      return this.screenWidth <= 768;
    },
    translatedHeaders() {
      return [
        {
          align: "center",
          key: "",
          width: "2%",
          sortable: false,
        },
        {
          title: this.$t("database.homeUniversity"),
          align: "start",
          key: "homeUniversity",
          width: "25%",
        },
        {
          title: this.$t("database.courseCode"),
          align: "start",
          key: "courseCode",
          width: "12%",
        },
        {
          title: this.$t("database.courseName"),
          align: "start",
          key: "courseName",
          width: "45%",
        },
        {
          title: this.$t("courses.availableCourses"),
          key: "count",
          align: "center",
          width: "15%",
        },
        {
          title: this.$t("courses.availableSemesters"),
          key: "semesters",
          align: "end",
          width: "40%",
        },
      ];
    },
    translatedHeadersCourses() {
      return [
        {
          title: this.$t("database.courseCode"),
          align: "start",
          key: "courseCode",
        },
        {
          title: this.$t("database.courseName"),
          align: "start",
          key: "courseName",
        },
        {
          title: this.$t("database.country"),
          align: "end",
          key: "country",
        },
        {
          title: this.$t("database.university"),
          align: "end",
          key: "university",
        },
        {
          title: this.$t("database.ECTSPoints"),
          align: "end",
          key: "ECTSPoints",
        },
        {
          title: this.$t("database.comments"),
          align: "end",
          key: "comment",
        },
        {
          title: "",
          align: "end",
          key: "favorite",
          sortable: false,
        },
        {
          title: "",
          align: "end",
          key: "link",
          sortable: false,
        },
        {
          title: "",
          align: "end",
          key: "experience",
          sortable: false,
        }
      ];
    },
    translatedMobileHeaders() {
      return [
        {
          align: "center",
          key: "",
          sortable: false,
        },
        {
          title: this.$t("database.courseCode"),
          align: "start",
          key: "courseCode"
        },
        {
          title: this.$t("database.courseName"),
          align: "start",
          key: "courseName",
        },
      ];
    },
    numberLocale() {
      return this.$i18n?.locale === "en" ? "en-GB" : "nb-NO";
    },
    totalSearchedCourses() {
      const search = (this.courseSearch || "").trim();

      // Ingen søk: totalen er bare summen av alle underkurs i alle grupper
      if (!search) {
        return (this.filteredCourseList || []).reduce((total, group) => {
          return total + (Array.isArray(group.courses) ? group.courses.length : 0);
        }, 0);
      }

      // Søk: bruk samme filter-logikk som v-data-table bruker (rowSearchFilter)
      return (this.filteredCourseList || []).reduce((total, group) => {
        const matchesGroupRow = this.rowSearchFilter(null, search, { raw: group });
        if (!matchesGroupRow) return total;

        return total + (Array.isArray(group.courses) ? group.courses.length : 0);
      }, 0);
    },
    totalSearchGroups() {
      const search = (this.courseSearch || "").trim();

      // Ingen søk: totalen er bare antall grupper
      if (!search) {
        return this.filteredCourseList.length;
      }

      // Søk: bruk samme filter-logikk som v-data-table bruker (rowSearchFilter)
      return this.filteredCourseList.filter(group => {
        return this.rowSearchFilter(null, search, { raw: group });
      }).length;
    },
    totalExchanges() {
      return this.filteredCourseList.reduce(
        (sum, g) => sum + (g.courses?.length || 0),
        0
      );
    },
    groupWord() {
      return this.totalSearchGroups === 1
        ? this.$t("courses.subject_one")
        : this.$t("courses.subject_other");
    },
    exchangeWord() {
      return this.totalSearchedCourses === 1
        ? this.$t("courses.exchange_one")
        : this.$t("courses.exchange_other");
    },
    experiencesByExchangeId() {
      const map = {};
      for (const [id, experience] of Object.entries(this.experiences)) {
        const key = experience.exchangeId;
        if (key && !map[key]) map[key] = { id, ...experience };
      }
      return map;
    },
  },
  methods: {
    // "Norges teknisk-naturvitenskapelige universitet (NTNU)" -> "NTNU"
    shortUniversity(name) {
      const match = /\(([^)]+)\)\s*$/.exec(name || "");
      return match ? match[1] : name;
    },
    async loadExperiences() {
      this.experiences = await getExperiencesData();
    },
    updateScreenWidth() {
      this.screenWidth = window.innerWidth;
    },
    remove(item) {
      this.countryValues = this.countryValues.filter((i) => i !== item);
    },
    async fetchExchangeData() {
      try {
        this.coursetableLoading = true;

        const [exchanges, coursesByExchangeId] = await Promise.all([
          getExchangesData(),
          getCoursesData(),
        ]);
        if (!exchanges) {
          console.error("No data available");
          return;
        }

        this.exchanges = exchanges;

        // Temporary dictionary for grouping
        const grouped = {};

        const toArray = (obj) =>
          Array.isArray(obj) ? obj : Object.values(obj || {});

        for (const exchangeKey in exchanges) {
          const exchange = exchanges[exchangeKey];
          const courses = coursesByExchangeId[exchangeKey];
          if (!courses) continue;

          // Convert Høst and Vår to arrays
          const host = toArray(courses.Høst);
          const vaar = toArray(courses.Vår);

          const allCourses = [...host, ...vaar];

          for (const course of allCourses) {
            if (!course) continue;
            if (!course.replacedCourseCode && !course.replacedCourseName) continue;

            const code = (course.replacedCourseCode || "").trim();
            const name = course.replacedCourseName || "";

            const semesters = [];
            if (host.includes(course)) {
              semesters.push(this.$t("courses.fall"));
            }
            if (vaar.includes(course)) {
              semesters.push(this.$t("courses.spring"));
            }

            if (!grouped[code.trim()]) {
              grouped[code] = {
                id: code,
                homeUniversity: exchange.homeUniversity,
                courseCode: code,
                courseName: name,
                courses: [],
              };
            }

            if (exchange.homeUniversity && !this.homeUniversities.includes(exchange.homeUniversity)) {
              this.homeUniversities.push(exchange.homeUniversity);
            }

            const countryTranslated = this.$t(`countries.${exchange.country}`);

            const courseWithMeta = {
              ...course,
              country: countryTranslated,
              university: exchange.university,
              exchangeID: exchangeKey,
            };

            let skip_addition = false;
            for (const courseKey in grouped[code].courses) {
              const oldCourse = grouped[code].courses[courseKey];
              if (oldCourse.courseCode === courseWithMeta.courseCode &&
                oldCourse.university === courseWithMeta.university &&
                oldCourse.country === courseWithMeta.country) {
                skip_addition = true;
              }
            }

            if (skip_addition) {
              skip_addition = false;
              continue;
            }

            grouped[code].courses.push(courseWithMeta);

            grouped[code].count = grouped[code].courses.length;

            if (grouped[code].semesters) {
              const existingSemesters = new Set(
                grouped[code].semesters.split(", ")
              );
              semesters.forEach((sem) => existingSemesters.add(sem));
              grouped[code].semesters = Array.from(existingSemesters).join(", ");
            } else {
              grouped[code].semesters = semesters.join(", ");
            }
            // Sort semesters
            const semesterOrder = [this.$t("courses.fall"), this.$t("courses.spring")];
            grouped[code].semesters = grouped[code].semesters
              .split(", ")
              .sort((a, b) => semesterOrder.indexOf(a) - semesterOrder.indexOf(b))
              .join(", ");
          }
        }

        // Convert dict → array (Vuetify requires array)
        this.courseList = Object.values(grouped);
        this.filteredCourseList = this.courseList;

        // Sort by most common course first (highest count), then alphabetically by course code
        this.filteredCourseList.sort((a, b) => {
          if (b.count !== a.count) return b.count - a.count;
          if (a.courseCode < b.courseCode) return -1;
          if (a.courseCode > b.courseCode) return 1;
          return 0;
        });

      } catch (error) {
        console.error("Error fetching exchange data:", error);
      }
      finally {
        this.coursetableLoading = false;
      }
    },
    showComments(course) {
      this.currentCourseName = course.courseName;
      this.currentComments =
        course.comments || this.$t("exchanges.noComments");
      this.commentDialog = true;
    },
    closeCommentDialog() {
      this.commentDialog = false;
    },
    toggleInformationDialog(course) {
      this.informationDialog = !this.informationDialog;
      if (this.informationDialog) {
        this.currentCourse = course;
      }
    },
    closeInformationDialog() {
      this.informationDialog = false;
    },
    checkIfFavorite(course) {
      return this.favoriteCourses.some(favCourse =>
        Object.keys(course).every(key => course[key] === favCourse[key])
      );
    },
    toggleFavorite(course) {
      const user = auth.currentUser;

      if (!user) {
        toast.info(this.$t("exchanges.loginToFavorite"));
        return;
      }

      // Get country and university and add to course object
      const exchange = this.courseList.find(exchange =>
        (exchange.courses.Høst && exchange.courses.Høst.includes(course)) ||
        (exchange.courses.Vår && exchange.courses.Vår.includes(course))
      );

      if (exchange) {
        course.country = exchange.country;
        course.university = exchange.university;
      }

      // Add course to favorites if not already favorited, else remove it
      if (!this.checkIfFavorite(course)) {
        this.favoriteCourses.push(course);
        track("add_favorite");
      } else {
        this.favoriteCourses = this.favoriteCourses.filter(favCourse =>
          !Object.keys(course).every(key => course[key] === favCourse[key])
        );
      }

      this.saveFavoriteCourses().catch(error => {
        toast.error(this.$t("exchanges.errorSavingFavorites"));
        console.error("Error saving favorite courses:", error);
      });
    },
    async loadFavoriteCourses() {
      const user = auth.currentUser;
      if (!user) {
        this.favoriteCourses = [];
        return;
      }

      const snapshot = await get(dbRef(db, `users/${user.uid}/favoriteCourses`));
      const courses = snapshot.val();
      this.favoriteCourses = courses
        ? Object.keys(courses).map((key) => ({ id: key, ...courses[key] }))
        : [];
    },
    async saveFavoriteCourses() {
      const user = auth.currentUser;
      if (!user) return;

      const userRef = dbRef(db, `users/${user.uid}/favoriteCourses`);
      const updates = {};

      this.favoriteCourses.forEach((course, index) => {
        updates[index] = course;
      });

      await set(userRef, updates);
    },
    checkRouterParams() {
      if (!this.$route || !this.$route.query) return;

      const search = this.$route.query.search;
      if (search) {
        this.courseSearch = search;
      }
    },
    updateSearchQuery() {
      this.$router.replace({ query: { search: this.courseSearch || undefined } });
    },
    rowSearchFilter(value, search, item) {
      if (!search) return true;

      const raw = item?.raw ?? item; // fallback in case it's already raw

      // Split the search input into separate words
      const words = search
        .toLowerCase()
        .trim()
        .split(/\s+/);

      // Pick only the fields you actually want to search in
      const fieldsToSearch = [
        "courseCode",
        "courseName",
        "count",
        "semesters",
      ];

      const rowText = fieldsToSearch
        .map((key) => (raw[key] != null ? String(raw[key]) : ""))
        .join(" ")
        .toLowerCase();

      // Every word in the search must appear somewhere in the row text
      return words.every((word) => fuzzyMatch(rowText, word));
    },
    routeToExchange(item) {
      if (!item.exchangeID || !this.exchanges || !this.exchanges[item.exchangeID]) {
        console.error("routeToExchange: exchange not found for course", item);
        return;
      }

      const exchange = this.exchanges[item.exchangeID];
      const translatedCountry = this.$t(`countries.${exchange.country}`);

      const searchString = translatedCountry + " " + exchange.university + " " + exchange.homeUniversity + " " + exchange.study + " " + exchange.studyYear + " " + exchange.year;

      this.$router.push({ name: "Exchanges", query: { search: searchString, r: item.exchangeID } });
    },
    toggleChip(university) {
      if (this.selectedUniversity === university) {
        // Deselect if already selected
        this.selectedUniversity = "";
        this.filteredCourseList = this.courseList; // Reset filter
        return;
      }

      // Apply filter
      this.selectedUniversity = university;

      this.filteredCourseList = this.courseList.filter(course => course.homeUniversity === university);
    }
  },


};
</script>

<style>
.v-data-table table tr th,
.v-data-table table tr td {
  padding: 0 8px !important;
}

.selected {
  background-color: var(--second-color) !important;
  color: var(--fifth-color) !important;
}

.search-summary {
  font-size: 14px;
  color: #6b7280;
  margin-bottom: 8px;
}

.experience-icon-link {
  color: var(--second-color, #3f72af);
  display: inline-flex;
  align-items: center;
}

.experience-icon-link:hover .v-icon {
  opacity: 0.7;
}
</style>

<style scoped>
.mobile-row-meta {
  font-size: 0.75rem;
  opacity: 0.65;
}
</style>
