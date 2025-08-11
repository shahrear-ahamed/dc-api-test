const express = require("express");
const router = express.Router();

const profileRoutes = require("../modules/v1/profile/profile.routes");
const ticketRoutes = require("../modules/v1/ticket/ticket.routes");
const notebookRoutes = require("../modules/v1/notebook/notebook.routes");
const participantProfileRoutes = require("../modules/v1/participant-profile/participant-profile.routes");
const settingsRoutes = require("../modules/v1/settings/settings.routes");
const aiChatRoutes = require("../modules/v1/ai-chat/ai-chat.routes");
const compareRoutes = require("../modules/v1/compare/compare.routes");
const authRoutes = require("../modules/v1/auth/auth.routes");
const staffRoutes = require("../modules/v1/staff/staff.routes");
const detailedMemberRoutes = require("../modules/v1/detailed-member/detailed-member.routes");
const csvTrackRoutes = require("../modules/v1/csv-track/csv-track.routes");
const nonRegisteredParticipantProvidedServiceRoutes = require("../modules/v1/non-registered-participant-provided-service/non-registered-participant-provided-service.routes");
const departmentRoutes = require("../modules/v1/department/department.routes");
const eventRoutes = require("../modules/v1/event/event.routes");
const goalRoutes = require("../modules/v1/goal/goal.routes");
const memberRoutes = require("../modules/v1/member/member.routes");
const positionRoutes = require("../modules/v1/position/position.routes");
const projectRoutes = require("../modules/v1/project/project.routes");
const providedServiceRoutes = require("../modules/v1/provided-service/provided-service.routes");
const staffTravelRoutes = require("../modules/v1/staff-travel/staff-travel.routes");
const transcribeRoutes = require("../modules/v1/transcribe/transcribe.routes");
const notificationRoutes = require("../modules/v1/notification/notification.routes");
const disabilityRoutes = require("../modules/v1/disability/disability.routes");
const saleRoutes = require("../modules/v1/sale/sale.routes");
const summaryRoutes = require("../modules/v1/summary/summary.routes");
// Insight backend apis
const insightRoutes = require("../modules/v1/insight/insight/insight.routes");
const insightCategoryRoutes = require("../modules/v1/insight/category/category.routes");
const insightTicketTypeRoutes = require("../modules/v1/insight/ticket-type/ticket-type.routes");
const insightRootCauseRoutes = require("../modules/v1/insight/root-cause/root-cause.routes");
const insightBusinessImpactRoutes = require("../modules/v1/insight/business-impact/business-impact.routes");

// Price Arrangement
const subCategoryRoutes = require("../modules/v1/price-arrangement/sub-category/sub-category.routes");
const supportItemRoutes = require("../modules/v1/price-arrangement/support-item/support-item.routes");
const priceArrangementRoutes = require("../modules/v1/price-arrangement/price-arrangement/price-arrangement.routes");

// Intake
const refereeRoutes = require("../modules/v1/intake/referee/referee.routes");
const participantRoutes = require("../modules/v1/intake/participant/participant.routes");
const bspRoutes = require("../modules/v1/intake/bsp/bsp.routes");
const alliedHealthRoutes = require("../modules/v1/intake/allied-health/allied-health.routes");
const planManagedOrganisationRoutes = require("../modules/v1/intake/plan-managed-organisation/plan-managed-organisation.routes");
const authenticationMiddleware = require("../middleware/authentication.middleware");

const moduleRoutes = [
	// Core resources
	{ path: "/profiles", route: profileRoutes, authorized: true, old: "/profiles" },
	{ path: "/tickets", route: ticketRoutes, authorized: true, old: "/tickets" },
	{
		path: "/notebooks",
		route: notebookRoutes,
		authorized: true,
		old: "/ds-participant-profile",
		note: "Future"
	},
	{
		path: "/ds-participant-profiles",
		route: participantProfileRoutes,
		authorized: true,
		old: "/DSParticipantProfile",
		note: "Future"
	},
	{ path: "/ai/pdf", route: aiChatRoutes, authorized: true, old: "/pdf" },
	{ path: "/users", route: authRoutes, authorized: false, old: "/user" },
	{ path: "/staff", route: staffRoutes, authorized: true, old: "/staff" },
	{
		path: "/members-with-details",
		route: detailedMemberRoutes,
		authorized: true,
		old: "/membersWithDetails"
	},
	{ path: "/csv-track", route: csvTrackRoutes, authorized: true, old: "/CSVTrack" },
	{
		path: "/non-registered-participant-provided-services",
		route: nonRegisteredParticipantProvidedServiceRoutes,
		authorized: true,
		old: "/nonRegisteredParticipantProvidedService",
		note: "can't change cz of find"
	},
	{ path: "/settings", route: settingsRoutes, authorized: true, old: "/settings" },
	{ path: "/compare", route: compareRoutes, authorized: true, old: "/compare" },
	{ path: "/departments", route: departmentRoutes, authorized: true, old: "/department" },
	{ path: "/events", route: eventRoutes, authorized: true, old: "/events" },
	{ path: "/goals", route: goalRoutes, authorized: true, old: "/goals" },
	{ path: "/members", route: memberRoutes, authorized: true, old: "/members" },
	{ path: "/positions", route: positionRoutes, authorized: true, old: "/position" },
	{ path: "/projects", route: projectRoutes, authorized: true, old: "/projects" },
	{
		path: "/provided-services",
		route: providedServiceRoutes,
		authorized: true,
		old: "/providedServices"
	},
	{
		path: "/staff-travel",
		route: staffTravelRoutes,
		authorized: true,
		old: "/staffTravel",
		note: "can't change cz of find"
	},
	{ path: "/transcribe", route: transcribeRoutes, authorized: true, old: "/transcribe" },
	{
		path: "/test-notification",
		route: notificationRoutes,
		authorized: true,
		old: "/testNotification"
	},
	{ path: "/disabilities", route: disabilityRoutes, authorized: true, old: "/disabilities" },

	// Sales
	{ path: "/sales/ds", route: saleRoutes, authorized: true, old: "/sales/ds" },
	{ path: "/sales/ds/summary", route: summaryRoutes, authorized: true, old: "/sales/ds/summary" },

	// Insights
	{ path: "/insights", route: insightRoutes, authorized: true, old: "/insights" },
	{
		path: "/insight-categories",
		route: insightCategoryRoutes,
		authorized: true,
		old: "/insightCategory"
	},
	{
		path: "/insight-ticket-types",
		route: insightTicketTypeRoutes,
		authorized: true,
		old: "/insightTicketType"
	},
	{
		path: "/insight-root-causes",
		route: insightRootCauseRoutes,
		authorized: true,
		old: "/insightRootCause"
	},
	{
		path: "/insight-business-impacts",
		route: insightBusinessImpactRoutes,
		authorized: true,
		old: "/insightBusinessImpact"
	},

	// Price Arrangements
	{ path: "/sub-categories", route: subCategoryRoutes, authorized: true, old: "/subCategory" },
	{ path: "/support-items", route: supportItemRoutes, authorized: true, old: "/supportItem" },
	{
		path: "/price-arrangements",
		route: priceArrangementRoutes,
		authorized: true,
		old: "/priceArrangements"
	},

	// Intake
	{ path: "/referees", route: refereeRoutes, authorized: true, old: "/referee" },
	{ path: "/participants", route: participantRoutes, authorized: true, old: "/participant" },
	{ path: "/bsp", route: bspRoutes, authorized: true, old: "/bsp" },
	{ path: "/allied-health", route: alliedHealthRoutes, authorized: true, old: "/alliedHealth" },
	{
		path: "/plan-managed-organisations",
		route: planManagedOrganisationRoutes,
		authorized: true,
		old: "/planManagedOrganisation"
	}
];

moduleRoutes.forEach(({ path, route, authorized }) => {
	if (authorized) {
		router.use(path, authenticationMiddleware, route);
	} else {
		router.use(path, route);
	}
});

module.exports = router;

/**
 * { path: '/DSParticipantProfile', route: participantProfileRoutes }
 * { path: '/ai-chats', route: aiChatRoutes }
 * { path: "/staffs", route: staffRoutes }
 * { path: "/detailed-members", route: detailedMemberRoutes }
 * { path: '/csv-tracks', route: csvTrackRoutes }
 * {
        path: "/non-registered-participant-provided-services",
        route: nonRegisteredParticipantProvidedServiceRoutes
    }
 * { path: '/departments', route: departmentRoutes }
 * { path: '/positions', route: positionRoutes }
 * { path: "/provided-services", route: providedServiceRoutes }
 * { path: '/staff-travels', route: staffTravelRoutes }
 * { path: '/transcribes', route: transcribeRoutes }
 * { path: "/notifications", route: notificationRoutes }
 * { path: "/notebooks", route: notebookRoutes }
 */
