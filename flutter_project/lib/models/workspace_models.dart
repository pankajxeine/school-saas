enum PlanTier { growth, scale, enterprise }

enum NavSection { workspace, delivery, governance, system }

class Tenant {
  const Tenant({
    required this.id,
    required this.name,
    required this.domain,
    required this.region,
    required this.plan,
    required this.mrr,
    required this.activeSeats,
    required this.seatCap,
    required this.apiUsedM,
    required this.apiCapM,
    required this.storageGb,
    required this.storageCapGb,
    required this.slaUptime,
    required this.dailyApiSeries,
    this.ssoEnforced = true,
    this.mfaRequired = true,
  });

  final String id;
  final String name;
  final String domain;
  final String region;
  final PlanTier plan;
  final int mrr;
  final int activeSeats;
  final int seatCap;
  final double apiUsedM;
  final double apiCapM;
  final int storageGb;
  final int storageCapGb;
  final double slaUptime;
  final List<double> dailyApiSeries;
  final bool ssoEnforced;
  final bool mfaRequired;

  double get apiUtilization => (apiUsedM / apiCapM).clamp(0.0, 1.0);
  double get storageUtilization => (storageGb / storageCapGb).clamp(0.0, 1.0);
  String get initials => name.split(' ').where((p) => p.isNotEmpty).take(2).map((p) => p[0]).join().toUpperCase();
}

class AppRecord {
  const AppRecord({
    required this.id,
    required this.name,
    required this.slug,
    required this.tenantId,
    required this.platform,
    required this.env,
    required this.status,
    required this.version,
    required this.latencyMs,
    required this.requests24h,
    required this.owner,
  });

  final String id;
  final String name;
  final String slug;
  final String tenantId;
  final String platform;
  final String env;
  final String status;
  final String version;
  final int latencyMs;
  final int requests24h;
  final String owner;
}

class GlobalUser {
  const GlobalUser({
    required this.id,
    required this.name,
    required this.email,
    required this.tenantId,
    required this.tenantName,
    required this.roleName,
    required this.mfaEnabled,
    required this.status,
    required this.lastActive,
    this.isInvite = false,
  });

  final String id;
  final String name;
  final String email;
  final String tenantId;
  final String tenantName;
  final String roleName;
  final bool mfaEnabled;
  final String status;
  final String lastActive;
  final bool isInvite;
}

class AppNotification {
  const AppNotification({
    required this.id,
    required this.title,
    required this.body,
    required this.timeAgo,
    this.read = false,
  });

  final String id;
  final String title;
  final String body;
  final String timeAgo;
  final bool read;

  AppNotification copyWith({bool? read}) {
    return AppNotification(
      id: id,
      title: title,
      body: body,
      timeAgo: timeAgo,
      read: read ?? this.read,
    );
  }
}

class FeatureFlagItem {
  const FeatureFlagItem({
    required this.key,
    required this.title,
    required this.owner,
    required this.devEnabled,
    required this.stagingEnabled,
    required this.prodEnabled,
    required this.rolloutPercent,
  });

  final String key;
  final String title;
  final String owner;
  final bool devEnabled;
  final bool stagingEnabled;
  final bool prodEnabled;
  final int rolloutPercent;

  bool get hasParityDrift => prodEnabled && !stagingEnabled;

  FeatureFlagItem copyWith({bool? prodEnabled, bool? stagingEnabled, int? rolloutPercent}) {
    return FeatureFlagItem(
      key: key,
      title: title,
      owner: owner,
      devEnabled: devEnabled,
      stagingEnabled: stagingEnabled ?? this.stagingEnabled,
      prodEnabled: prodEnabled ?? this.prodEnabled,
      rolloutPercent: rolloutPercent ?? this.rolloutPercent,
    );
  }
}

class AuditEvent {
  const AuditEvent({
    required this.id,
    required this.actor,
    required this.action,
    required this.summary,
    required this.outcome,
    required this.timestamp,
    required this.environment,
  });

  final String id;
  final String actor;
  final String action;
  final String summary;
  final String outcome;
  final String timestamp;
  final String environment;
}

class TeamMember {
  const TeamMember({
    required this.name,
    required this.email,
    required this.role,
    required this.mfaEnabled,
    required this.status,
  });

  final String name;
  final String email;
  final String role;
  final bool mfaEnabled;
  final String status;
}
