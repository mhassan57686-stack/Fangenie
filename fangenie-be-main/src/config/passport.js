const { Strategy: JwtStrategy, ExtractJwt } = require('passport-jwt');
const User = require('@models/User');
const config = require('./index');

module.exports = (passport) => {
  const opts = {
    jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
    secretOrKey: config.jwtSecret
  };

  passport.use(
    new JwtStrategy(opts, async (jwtPayload, done) => {
      try {
        const user = await User.findById(jwtPayload.id);
        
        if (!user) {
          return done(null, false);
        }
        
        if (user.status !== 'active') {
          return done(null, false, { message: 'User account is not active' });
        }
        
        return done(null, user);
      } catch (error) {
        return done(error, false);
      }
    })
  );
}; 